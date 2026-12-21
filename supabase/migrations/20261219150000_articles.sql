-- =====================================================================
-- PANAH Articles — free community publishing with AI-assisted moderation
-- and final owner approval.
--
-- Security model (same pattern as support tickets / ops):
--  * Every table lives in the UNEXPOSED schema `therapist_private` with RLS
--    enabled and all privileges revoked from public/anon/authenticated.
--  * Access happens only through SECURITY DEFINER RPCs with an explicit
--    `search_path = ''`, explicit auth.uid() ownership checks, and explicit
--    EXECUTE grants (public reads → anon+authenticated, author actions →
--    authenticated, AI pipeline → service_role only, owner moderation →
--    therapist_private.actor(true)).
--  * Public readers only ever see the immutable `live` snapshot that the
--    owner (or a trusted-author auto-publish) approved. Edits by the author
--    never leak to the public before re-approval.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function therapist_private.slugify(src text)
returns text language sql immutable set search_path = '' as $$
  -- Normalises Arabic ي/ك/ة, turns ZWNJ into '-', drops tatweel + diacritics,
  -- keeps a-z, 0-9, Persian/Arabic letters (U+0621..U+06CC) and Persian digits.
  select btrim(left(
    regexp_replace(
      regexp_replace(
        translate(lower(coalesce(src, '')), 'يكة' || chr(8204) || chr(1600), 'یکه-'),
        '[' || chr(1611) || '-' || chr(1618) || ']', '', 'g'),
      '[^a-z0-9' || chr(1569) || '-' || chr(1740) || chr(1776) || '-' || chr(1785) || ']+', '-', 'g'),
    80), '-')
$$;

-- Markdown body -> plain text (for search, word count and AI review).
create or replace function therapist_private.md_text(body text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(
    regexp_replace(
      regexp_replace(coalesce(body, ''), '!\[[^\]]*\]\([^)]*\)', ' ', 'g'),
      '\]\([^)]*\)', ' ', 'g'),
    '[#*>`_~\[\]|-]+', ' ', 'g')
$$;

create or replace function therapist_private.word_count(txt text)
returns integer language sql immutable set search_path = '' as $$
  select coalesce(array_length(regexp_split_to_array(nullif(trim(coalesce(txt, '')), ''), '\s+'), 1), 0)
$$;

create or replace function therapist_private.is_owner(p_uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.admin_users a
    join therapist_private.owner_identity o using (user_id)
    join auth.users u on u.id = a.user_id
    where a.user_id = p_uid and u.email_confirmed_at is not null)
$$;

create or replace function therapist_private.is_verified_pro(p_uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select from public.psychologists where id = p_uid and status = 'active')
$$;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------
create table therapist_private.article_categories (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (length(name) between 2 and 60),
  description text not null default '' check (length(description) <= 300),
  sort smallint not null default 100
);

insert into therapist_private.article_categories (slug, name, description, sort) values
  ('anxiety',        'اضطراب و استرس',          'شناخت، پیشگیری و درمان اضطراب، حملات پانیک و استرس مزمن', 10),
  ('depression',     'افسردگی و خلق',           'نشانه‌ها، علل و رویکردهای درمانی افسردگی و اختلالات خلقی', 20),
  ('relationships',  'روابط و زوج‌درمانی',       'ارتباط سالم، دلبستگی، ازدواج، طلاق و حل تعارض', 30),
  ('family',         'خانواده و فرزندپروری',     'فرزندپروری، سلامت روان کودک و نوجوان و پویایی خانواده', 40),
  ('self-growth',    'خودشناسی و رشد فردی',      'عزت‌نفس، هوش هیجانی، شخصیت و مهارت‌های زندگی', 50),
  ('trauma',         'تروما و سوگ',              'آسیب‌های روانی، PTSD، سوگ و تاب‌آوری', 60),
  ('addiction',      'اعتیاد و رفتارهای وسواسی', 'اعتیاد، وسواس، رفتارهای اجباری و بهبودی', 70),
  ('sleep-body',     'خواب، بدن و ذهن',          'خواب، تغذیه، ورزش و ارتباط ذهن و بدن', 80),
  ('work',           'سلامت روان در کار و تحصیل', 'فرسودگی شغلی، تمرکز، تحصیل و تعادل کار و زندگی', 90),
  ('therapy',        'رویکردهای درمانی',          'CBT، ACT، طرحواره‌درمانی، روان‌پویشی و سایر روش‌های درمان', 100),
  ('disorders',      'اختلالات روانی',            'شناخت علمی اختلالات روان‌پزشکی و مسیر درمان', 110),
  ('general',        'سلامت روان عمومی',          'دانستنی‌های عمومی روانشناسی و سلامت روان', 200);

create table therapist_private.article_authors (
  user_id uuid primary key references auth.users(id) on delete cascade,
  slug text not null unique check (length(slug) between 2 and 90 and slug !~ '[/?#\s]'),
  display_name text not null check (length(display_name) between 2 and 80),
  bio text not null default '' check (length(bio) <= 600),
  credentials text not null default '' check (length(credentials) <= 160),
  avatar_url text check (avatar_url is null or length(avatar_url) <= 400),
  trusted boolean not null default false,
  banned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table therapist_private.articles (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  slug text unique,
  status text not null default 'draft'
    check (status in ('draft','submitted','in_review','changes_requested','rejected','published')),
  -- working copy (author-editable)
  title text not null default '' check (length(title) <= 120),
  excerpt text not null default '' check (length(excerpt) <= 320),
  body text not null default '' check (length(body) <= 100000),  -- Markdown
  content_text text not null default '',
  word_count integer not null default 0,
  content_hash text,
  cover_url text check (cover_url is null or length(cover_url) <= 400),
  cover_alt text not null default '' check (length(cover_alt) <= 160),
  category text references therapist_private.article_categories(slug),
  tags text[] not null default '{}' check (cardinality(tags) <= 8),
  refs jsonb not null default '[]'::jsonb
    check (jsonb_typeof(refs) = 'array' and jsonb_array_length(refs) <= 40),
  seo_title text not null default '' check (length(seo_title) <= 80),
  meta_description text not null default '' check (length(meta_description) <= 180),
  focus_keyword text not null default '' check (length(focus_keyword) <= 60),
  -- moderation
  ai_review jsonb,
  ai_score smallint check (ai_score between 0 and 100),
  ai_decision text check (ai_decision in ('pass','review','reject')),
  ai_reviewed_at timestamptz,
  editor_note text not null default '' check (length(editor_note) <= 2000),
  submitted_at timestamptz,
  -- public snapshot
  live jsonb,
  live_search tsvector,
  pub_category text,
  pub_tags text[],
  published_at timestamptz,
  live_updated_at timestamptz,
  views bigint not null default 0,
  likes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_articles_author on therapist_private.articles (author_id, updated_at desc);
create index idx_articles_status on therapist_private.articles (status, submitted_at);
create index idx_articles_live_pub on therapist_private.articles (published_at desc) where live is not null;
create index idx_articles_live_cat on therapist_private.articles (pub_category, published_at desc) where live is not null;
create index idx_articles_live_tags on therapist_private.articles using gin (pub_tags) where live is not null;
create index idx_articles_live_search on therapist_private.articles using gin (live_search) where live is not null;
create index idx_articles_hash on therapist_private.articles (content_hash) where content_hash is not null;

create table therapist_private.article_events (
  id bigint generated always as identity primary key,
  article_id uuid not null references therapist_private.articles(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check (length(kind) <= 40),
  note text not null default '' check (length(note) <= 2000),
  created_at timestamptz not null default now()
);
create index idx_article_events_article on therapist_private.article_events (article_id, created_at desc);
create index idx_article_events_actor_kind on therapist_private.article_events (actor_id, kind, created_at desc);

create table therapist_private.article_likes (
  article_id uuid not null references therapist_private.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (article_id, user_id)
);
create index idx_article_likes_user on therapist_private.article_likes (user_id);

create table therapist_private.article_comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references therapist_private.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references therapist_private.article_comments(id) on delete cascade,
  body text not null check (length(trim(body)) between 2 and 1500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  ai_flags jsonb,
  created_at timestamptz not null default now()
);
create index idx_article_comments_article on therapist_private.article_comments (article_id, status, created_at);
create index idx_article_comments_user on therapist_private.article_comments (user_id, created_at desc);
create index idx_article_comments_status on therapist_private.article_comments (status, created_at desc);

create table therapist_private.article_ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default ((now() at time zone 'Asia/Tehran')::date),
  uses integer not null default 0,
  primary key (user_id, day)
);

alter table therapist_private.article_categories enable row level security;
alter table therapist_private.article_authors   enable row level security;
alter table therapist_private.articles          enable row level security;
alter table therapist_private.article_events    enable row level security;
alter table therapist_private.article_likes     enable row level security;
alter table therapist_private.article_comments  enable row level security;
alter table therapist_private.article_ai_usage  enable row level security;
revoke all on
  therapist_private.article_categories, therapist_private.article_authors, therapist_private.articles,
  therapist_private.article_events, therapist_private.article_likes, therapist_private.article_comments,
  therapist_private.article_ai_usage
from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Internal helpers (not exposed)
-- ---------------------------------------------------------------------
create or replace function therapist_private.unique_slug(base text, tbl text, self_id text)
returns text language plpgsql volatile set search_path = '' as $$
declare
  root text := coalesce(nullif(therapist_private.slugify(base), ''), 'maghale');
  candidate text := root;
  n integer := 1;
  taken boolean;
begin
  loop
    if tbl = 'articles' then
      select exists(select from therapist_private.articles where slug = candidate and id::text <> coalesce(self_id, '')) into taken;
    else
      select exists(select from therapist_private.article_authors where slug = candidate and user_id::text <> coalesce(self_id, '')) into taken;
    end if;
    exit when not taken;
    n := n + 1;
    candidate := root || '-' || n;
  end loop;
  return candidate;
end $$;

create or replace function therapist_private.ensure_author(p_uid uuid)
returns therapist_private.article_authors language plpgsql volatile security definer set search_path = '' as $$
declare
  rec therapist_private.article_authors;
  nm text;
begin
  select * into rec from therapist_private.article_authors where user_id = p_uid;
  if found then return rec; end if;
  select coalesce(nullif(trim(ps.full_name), ''), nullif(trim(pr.full_name), ''), 'نویسنده پناه')
    into nm
  from (select p_uid as id) x
  left join public.psychologists ps on ps.id = x.id
  left join public.profiles pr on pr.id = x.id;
  nm := left(nm, 80);
  insert into therapist_private.article_authors (user_id, slug, display_name)
  values (p_uid, therapist_private.unique_slug(nm, 'authors', p_uid::text), nm)
  returning * into rec;
  return rec;
end $$;

create or replace function therapist_private.author_json(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'slug', a.slug, 'name', a.display_name, 'bio', a.bio, 'credentials', a.credentials,
    'avatar_url', a.avatar_url, 'verified', therapist_private.is_verified_pro(a.user_id))
  from therapist_private.article_authors a where a.user_id = p_uid
$$;

create or replace function therapist_private.article_card(a therapist_private.articles)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'slug', a.slug,
    'title', a.live->>'title',
    'excerpt', a.live->>'excerpt',
    'cover_url', a.live->>'cover_url',
    'cover_alt', a.live->>'cover_alt',
    'category', a.pub_category,
    'category_name', (select name from therapist_private.article_categories where slug = a.pub_category),
    'tags', to_jsonb(coalesce(a.pub_tags, '{}')),
    'reading_minutes', coalesce((a.live->>'reading_minutes')::int, 1),
    'published_at', a.published_at,
    'updated_at', a.live_updated_at,
    'views', a.views,
    'likes', a.likes,
    'author', therapist_private.author_json(a.author_id))
$$;

create or replace function therapist_private.article_publish(p_id uuid, p_actor uuid, p_kind text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  a therapist_private.articles;
  crisis boolean;
begin
  select * into a from therapist_private.articles where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  crisis := coalesce((a.ai_review->>'crisis_resources_needed')::boolean, false)
    or a.content_text ~ '(خودکشی|خودزنی|آسیب به خود|اقدام به خودکشی|افکار خودکشی)';
  update therapist_private.articles set
    status = 'published',
    slug = coalesce(slug, therapist_private.unique_slug(a.title, 'articles', a.id::text)),
    live = jsonb_build_object(
      'title', a.title, 'excerpt', a.excerpt, 'body', a.body,
      'cover_url', a.cover_url, 'cover_alt', a.cover_alt,
      'category', a.category, 'tags', to_jsonb(a.tags), 'refs', a.refs,
      'seo_title', a.seo_title, 'meta_description', a.meta_description, 'focus_keyword', a.focus_keyword,
      'word_count', a.word_count, 'reading_minutes', greatest(1, ceil(a.word_count / 200.0)::int),
      'crisis', crisis, 'reviewed_at', now()),
    live_search =
      setweight(to_tsvector('simple', coalesce(a.title, '')), 'A') ||
      setweight(to_tsvector('simple', coalesce(a.excerpt, '') || ' ' || array_to_string(a.tags, ' ') || ' ' || coalesce(a.focus_keyword, '')), 'B') ||
      setweight(to_tsvector('simple', left(coalesce(a.content_text, ''), 200000)), 'C'),
    pub_category = a.category,
    pub_tags = a.tags,
    published_at = coalesce(a.published_at, now()),
    live_updated_at = now(),
    editor_note = '',
    updated_at = now()
  where id = p_id;
  insert into therapist_private.article_events (article_id, actor_id, kind, note)
  values (p_id, p_actor, p_kind, '');
end $$;

revoke all on function
  therapist_private.slugify(text), therapist_private.md_text(text), therapist_private.word_count(text),
  therapist_private.is_owner(uuid), therapist_private.is_verified_pro(uuid),
  therapist_private.unique_slug(text, text, text), therapist_private.ensure_author(uuid),
  therapist_private.author_json(uuid), therapist_private.article_card(therapist_private.articles),
  therapist_private.article_publish(uuid, uuid, text)
from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Public read RPCs (anon + authenticated)
-- ---------------------------------------------------------------------
create or replace function public.article_categories_list()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'description', c.description,
    'count', (select count(*) from therapist_private.articles a where a.live is not null and a.pub_category = c.slug)
  ) order by c.sort), '[]'::jsonb)
  from therapist_private.article_categories c
$$;

create or replace function public.articles_list(
  p_category text default null, p_tag text default null, p_q text default null,
  p_author text default null, p_sort text default 'new', p_page integer default 0, p_size integer default 12)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  q text := nullif(left(trim(coalesce(p_q, '')), 100), '');
  tsq tsquery;
  author_uid uuid;
  sz integer := greatest(1, least(coalesce(p_size, 12), 48));
  pg integer := greatest(0, least(coalesce(p_page, 0), 1000));
begin
  if q is not null then tsq := websearch_to_tsquery('simple', q); end if;
  if nullif(p_author, '') is not null then
    select user_id into author_uid from therapist_private.article_authors where slug = p_author and not banned;
    if author_uid is null then return jsonb_build_object('count', 0, 'rows', '[]'::jsonb); end if;
  end if;
  return (
    with m as materialized (
      select a.* from therapist_private.articles a
      where a.live is not null
        and (nullif(p_category, '') is null or a.pub_category = p_category)
        and (nullif(p_tag, '') is null or a.pub_tags @> array[left(p_tag, 40)])
        and (author_uid is null or a.author_id = author_uid)
        and (q is null or a.live_search @@ tsq or strpos(lower(a.live->>'title'), lower(q)) > 0)
        and not exists (select from therapist_private.article_authors b where b.user_id = a.author_id and b.banned)
    )
    select jsonb_build_object(
      'count', (select count(*) from m),
      'rows', coalesce((
        select jsonb_agg(therapist_private.article_card(x) order by
          case when p_sort = 'popular' then x.views + x.likes * 20 end desc nulls last,
          case when q is not null and p_sort = 'relevance' then ts_rank(x.live_search, tsq) end desc nulls last,
          x.published_at desc)
        from (select * from m order by
          case when p_sort = 'popular' then m.views + m.likes * 20 end desc nulls last,
          case when q is not null and p_sort = 'relevance' then ts_rank(m.live_search, tsq) end desc nulls last,
          m.published_at desc
          limit sz offset pg * sz) x), '[]'::jsonb))
  );
end $$;

create or replace function public.article_public(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  a therapist_private.articles;
  me uuid := auth.uid();
begin
  select * into a from therapist_private.articles x
  where x.slug = left(p_slug, 120) and x.live is not null
    and not exists (select from therapist_private.article_authors b where b.user_id = x.author_id and b.banned);
  if not found then return null; end if;
  return therapist_private.article_card(a) || jsonb_build_object(
    'body', a.live->>'body',
    'refs', a.live->'refs',
    'seo_title', a.live->>'seo_title',
    'meta_description', a.live->>'meta_description',
    'focus_keyword', a.live->>'focus_keyword',
    'word_count', (a.live->>'word_count')::int,
    'crisis', coalesce((a.live->>'crisis')::boolean, false),
    'reviewed_at', a.live->>'reviewed_at',
    'is_mine', me is not null and me = a.author_id,
    'liked', me is not null and exists (select from therapist_private.article_likes l where l.article_id = a.id and l.user_id = me),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'parent_id', c.parent_id, 'body', c.body, 'created_at', c.created_at,
        'status', c.status, 'mine', me is not null and c.user_id = me,
        'author_name', coalesce((select display_name from therapist_private.article_authors au where au.user_id = c.user_id), 'کاربر پناه'),
        'is_author', c.user_id = a.author_id,
        'verified', therapist_private.is_verified_pro(c.user_id)
      ) order by c.created_at)
      from (select * from therapist_private.article_comments c0
            where c0.article_id = a.id and (c0.status = 'approved' or (me is not null and c0.user_id = me and c0.status = 'pending'))
            order by c0.created_at limit 200) c), '[]'::jsonb),
    'related', coalesce((
      select jsonb_agg(therapist_private.article_card(r))
      from (select * from therapist_private.articles r0
            where r0.live is not null and r0.id <> a.id
              and (r0.pub_category = a.pub_category or r0.pub_tags && a.pub_tags)
            order by (r0.pub_tags && a.pub_tags) desc, r0.published_at desc limit 4) r), '[]'::jsonb));
end $$;

create or replace function public.article_author_public(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select therapist_private.author_json(a.user_id) || jsonb_build_object(
    'since', a.created_at,
    'articles_count', (select count(*) from therapist_private.articles x where x.author_id = a.user_id and x.live is not null),
    'total_views', (select coalesce(sum(views), 0) from therapist_private.articles x where x.author_id = a.user_id and x.live is not null))
  from therapist_private.article_authors a
  where a.slug = left(p_slug, 90) and not a.banned
    and exists (select from therapist_private.articles x where x.author_id = a.user_id and x.live is not null)
$$;

create or replace function public.article_sitemap()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'articles', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', a.slug, 'updated_at', a.live_updated_at, 'published_at', a.published_at,
        'title', a.live->>'title', 'excerpt', a.live->>'excerpt', 'cover_url', a.live->>'cover_url',
        'author', (select display_name from therapist_private.article_authors au where au.user_id = a.author_id))
        order by a.published_at desc)
      from therapist_private.articles a
      where a.live is not null
        and not exists (select from therapist_private.article_authors b where b.user_id = a.author_id and b.banned)), '[]'::jsonb),
    'authors', coalesce((select jsonb_agg(jsonb_build_object('slug', au.slug, 'updated_at', au.updated_at))
      from therapist_private.article_authors au
      where not au.banned and exists (select from therapist_private.articles x where x.author_id = au.user_id and x.live is not null)), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(c.slug order by c.sort) from therapist_private.article_categories c
      where exists (select from therapist_private.articles x where x.live is not null and x.pub_category = c.slug)), '[]'::jsonb))
$$;

create or replace function public.article_track_view(p_slug text)
returns void language sql volatile security definer set search_path = '' as $$
  update therapist_private.articles set views = views + 1
  where slug = left(p_slug, 120) and live is not null
$$;

revoke all on function
  public.article_categories_list(),
  public.articles_list(text, text, text, text, text, integer, integer),
  public.article_public(text),
  public.article_author_public(text),
  public.article_sitemap(),
  public.article_track_view(text)
from public;
grant execute on function
  public.article_categories_list(),
  public.articles_list(text, text, text, text, text, integer, integer),
  public.article_public(text),
  public.article_author_public(text),
  public.article_sitemap(),
  public.article_track_view(text)
to anon, authenticated;

-- ---------------------------------------------------------------------
-- Author RPCs (authenticated)
-- ---------------------------------------------------------------------
create or replace function public.article_me()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  au therapist_private.article_authors;
begin
  if me is null then raise exception 'unauthorized'; end if;
  au := therapist_private.ensure_author(me);
  return jsonb_build_object(
    'author', jsonb_build_object(
      'slug', au.slug, 'display_name', au.display_name, 'bio', au.bio, 'credentials', au.credentials,
      'avatar_url', au.avatar_url, 'trusted', au.trusted, 'banned', au.banned,
      'verified', therapist_private.is_verified_pro(me)),
    'articles', coalesce((select jsonb_agg(jsonb_build_object(
        'id', a.id, 'slug', a.slug, 'title', a.title, 'status', a.status,
        'is_live', a.live is not null, 'live_title', a.live->>'title',
        'ai_score', a.ai_score, 'ai_decision', a.ai_decision, 'editor_note', a.editor_note,
        'word_count', a.word_count, 'views', a.views, 'likes', a.likes,
        'updated_at', a.updated_at, 'published_at', a.published_at, 'submitted_at', a.submitted_at)
        order by a.updated_at desc)
      from therapist_private.articles a where a.author_id = me), '[]'::jsonb));
end $$;

create or replace function public.article_author_save(p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  nm text := left(trim(coalesce(p->>'display_name', '')), 80);
  av text := nullif(trim(coalesce(p->>'avatar_url', '')), '');
  au therapist_private.article_authors;
begin
  if me is null then raise exception 'unauthorized'; end if;
  au := therapist_private.ensure_author(me);
  if au.banned then raise exception 'banned'; end if;
  if length(nm) < 2 then raise exception 'invalid_name'; end if;
  if av is not null and av !~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/article-images/' || me::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'invalid_avatar';
  end if;
  update therapist_private.article_authors set
    display_name = nm,
    slug = case when display_name = nm then slug else therapist_private.unique_slug(nm, 'authors', me::text) end,
    bio = left(trim(coalesce(p->>'bio', '')), 600),
    credentials = left(trim(coalesce(p->>'credentials', '')), 160),
    avatar_url = av,
    updated_at = now()
  where user_id = me
  returning * into au;
  return jsonb_build_object('slug', au.slug);
end $$;

create or replace function public.article_draft(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  a therapist_private.articles;
begin
  if me is null then raise exception 'unauthorized'; end if;
  select * into a from therapist_private.articles where id = p_id and author_id = me;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'id', a.id, 'slug', a.slug, 'status', a.status, 'is_live', a.live is not null,
    'title', a.title, 'excerpt', a.excerpt, 'body', a.body,
    'cover_url', a.cover_url, 'cover_alt', a.cover_alt, 'category', a.category,
    'tags', to_jsonb(a.tags), 'refs', a.refs,
    'seo_title', a.seo_title, 'meta_description', a.meta_description, 'focus_keyword', a.focus_keyword,
    'word_count', a.word_count, 'ai_review', a.ai_review, 'ai_score', a.ai_score, 'ai_decision', a.ai_decision,
    'editor_note', a.editor_note, 'updated_at', a.updated_at, 'published_at', a.published_at,
    'events', coalesce((select jsonb_agg(jsonb_build_object('kind', e.kind, 'note', e.note, 'created_at', e.created_at) order by e.created_at desc)
      from (select * from therapist_private.article_events e0 where e0.article_id = a.id order by e0.created_at desc limit 30) e), '[]'::jsonb));
end $$;

create or replace function public.article_save(p_id uuid, p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  au therapist_private.articles;
  author therapist_private.article_authors;
  v_id uuid := p_id;
  v_body text := coalesce(p->>'body', '');
  v_text text;
  v_tags text[];
  v_refs jsonb;
  v_cover text := nullif(trim(coalesce(p->>'cover_url', '')), '');
  v_cat text := nullif(trim(coalesce(p->>'category', '')), '');
  r jsonb;
begin
  if me is null then raise exception 'unauthorized'; end if;
  author := therapist_private.ensure_author(me);
  if author.banned then raise exception 'banned'; end if;
  if length(v_body) > 100000 then raise exception 'content_too_large'; end if;
  if v_cover is not null and v_cover !~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/article-images/' || me::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'invalid_cover';
  end if;
  if v_cat is not null and not exists (select from therapist_private.article_categories where slug = v_cat) then
    raise exception 'invalid_category';
  end if;

  select coalesce(array_agg(distinct t) filter (where t <> ''), '{}') into v_tags
  from (select left(trim(regexp_replace(x, '[#,،]+', ' ', 'g')), 40) t
        from jsonb_array_elements_text(case when jsonb_typeof(p->'tags') = 'array' then p->'tags' else '[]'::jsonb end) x
        limit 8) s;

  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'title', left(trim(e->>'title'), 300),
      'authors', nullif(left(trim(coalesce(e->>'authors', '')), 300), ''),
      'year', nullif(left(trim(coalesce(e->>'year', '')), 12), ''),
      'source', nullif(left(trim(coalesce(e->>'source', '')), 200), ''),
      'doi', nullif(left(trim(coalesce(e->>'doi', '')), 120), ''),
      'url', case when coalesce(e->>'url', '') ~ '^https?://[^\s<>"]{3,}$' then left(e->>'url', 500) end))), '[]'::jsonb)
    into v_refs
  from (select e from jsonb_array_elements(case when jsonb_typeof(p->'refs') = 'array' then p->'refs' else '[]'::jsonb end) e
        where jsonb_typeof(e) = 'object' and length(trim(coalesce(e->>'title', ''))) >= 3 limit 40) s;

  v_text := therapist_private.md_text(v_body);

  if v_id is null then
    if (select count(*) from therapist_private.articles where author_id = me and live is null) >= 30 then
      raise exception 'too_many_drafts';
    end if;
    insert into therapist_private.articles (author_id) values (me) returning id into v_id;
  end if;

  select * into au from therapist_private.articles where id = v_id and author_id = me for update;
  if not found then raise exception 'not_found'; end if;
  if au.status in ('submitted', 'in_review') then raise exception 'locked'; end if;

  update therapist_private.articles set
    title = left(trim(coalesce(p->>'title', '')), 120),
    excerpt = left(trim(coalesce(p->>'excerpt', '')), 320),
    body = v_body,
    content_text = v_text,
    word_count = therapist_private.word_count(v_text),
    cover_url = v_cover,
    cover_alt = left(trim(coalesce(p->>'cover_alt', '')), 160),
    category = v_cat,
    tags = v_tags,
    refs = v_refs,
    seo_title = left(trim(coalesce(p->>'seo_title', '')), 80),
    meta_description = left(trim(coalesce(p->>'meta_description', '')), 180),
    focus_keyword = left(trim(coalesce(p->>'focus_keyword', '')), 60),
    status = case when status in ('published', 'rejected', 'changes_requested') then
               case when status = 'changes_requested' then 'changes_requested' else 'draft' end
             else status end,
    updated_at = now()
  where id = v_id
  returning * into au;

  return jsonb_build_object('id', au.id, 'status', au.status, 'updated_at', au.updated_at, 'word_count', au.word_count);
end $$;

create or replace function public.article_submit(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  a therapist_private.articles;
  author therapist_private.article_authors;
  v_hash text;
begin
  if me is null then raise exception 'unauthorized'; end if;
  author := therapist_private.ensure_author(me);
  if author.banned then raise exception 'banned'; end if;
  select * into a from therapist_private.articles where id = p_id and author_id = me for update;
  if not found then raise exception 'not_found'; end if;
  if a.status not in ('draft', 'changes_requested') then raise exception 'invalid_state'; end if;
  if length(a.title) < 10 then raise exception 'title_short'; end if;
  if length(a.excerpt) < 50 then raise exception 'excerpt_short'; end if;
  if a.category is null then raise exception 'category_required'; end if;
  if a.word_count < 300 then raise exception 'too_short'; end if;
  if jsonb_array_length(a.refs) < 1 then raise exception 'refs_required'; end if;
  if a.cover_url is not null and length(a.cover_alt) < 5 then raise exception 'cover_alt_required'; end if;
  if (select count(*) from therapist_private.article_events
      where actor_id = me and kind = 'submitted' and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'rate_limited';
  end if;
  v_hash := md5(regexp_replace(lower(a.content_text), '\s+', ' ', 'g'));
  if exists (select from therapist_private.articles x where x.content_hash = v_hash and x.id <> a.id) then
    raise exception 'duplicate_content';
  end if;
  update therapist_private.articles set
    status = 'submitted',
    submitted_at = now(),
    content_hash = v_hash,
    slug = case when published_at is null then therapist_private.unique_slug(a.title, 'articles', a.id::text) else slug end,
    ai_review = null, ai_score = null, ai_decision = null, ai_reviewed_at = null,
    updated_at = now()
  where id = a.id;
  insert into therapist_private.article_events (article_id, actor_id, kind) values (a.id, me, 'submitted');
  return jsonb_build_object('id', a.id, 'status', 'submitted');
end $$;

create or replace function public.article_withdraw(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'unauthorized'; end if;
  update therapist_private.articles set status = 'draft', updated_at = now()
  where id = p_id and author_id = me and status in ('submitted', 'in_review');
  if not found then raise exception 'invalid_state'; end if;
  insert into therapist_private.article_events (article_id, actor_id, kind) values (p_id, me, 'withdrawn');
end $$;

create or replace function public.article_delete(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'unauthorized'; end if;
  delete from therapist_private.articles where id = p_id and author_id = me;
  if not found then raise exception 'not_found'; end if;
end $$;

create or replace function public.article_like_toggle(p_slug text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_id uuid;
  v_liked boolean;
  v_likes integer;
begin
  if me is null then raise exception 'unauthorized'; end if;
  select id into v_id from therapist_private.articles where slug = left(p_slug, 120) and live is not null;
  if v_id is null then raise exception 'not_found'; end if;
  delete from therapist_private.article_likes where article_id = v_id and user_id = me;
  if found then
    v_liked := false;
    update therapist_private.articles set likes = greatest(0, likes - 1) where id = v_id returning likes into v_likes;
  else
    insert into therapist_private.article_likes (article_id, user_id) values (v_id, me);
    v_liked := true;
    update therapist_private.articles set likes = likes + 1 where id = v_id returning likes into v_likes;
  end if;
  return jsonb_build_object('liked', v_liked, 'likes', v_likes);
end $$;

create or replace function public.article_comment_add(p_slug text, p_body text, p_parent uuid default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_id uuid;
  v_body text := trim(coalesce(p_body, ''));
  v_cid uuid;
begin
  if me is null then raise exception 'unauthorized'; end if;
  if exists (select from therapist_private.article_authors where user_id = me and banned) then raise exception 'banned'; end if;
  if length(v_body) < 2 or length(v_body) > 1500 then raise exception 'invalid_body'; end if;
  select id into v_id from therapist_private.articles where slug = left(p_slug, 120) and live is not null;
  if v_id is null then raise exception 'not_found'; end if;
  if p_parent is not null and not exists (
    select from therapist_private.article_comments where id = p_parent and article_id = v_id and parent_id is null and status = 'approved') then
    raise exception 'invalid_parent';
  end if;
  if (select count(*) from therapist_private.article_comments where user_id = me and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'rate_limited';
  end if;
  insert into therapist_private.article_comments (article_id, user_id, parent_id, body)
  values (v_id, me, p_parent, v_body) returning id into v_cid;
  return jsonb_build_object('id', v_cid, 'status', 'pending');
end $$;

create or replace function public.article_comment_delete(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'unauthorized'; end if;
  delete from therapist_private.article_comments where id = p_id and user_id = me;
  if not found then raise exception 'not_found'; end if;
end $$;

revoke all on function
  public.article_me(), public.article_author_save(jsonb), public.article_draft(uuid),
  public.article_save(uuid, jsonb), public.article_submit(uuid), public.article_withdraw(uuid),
  public.article_delete(uuid), public.article_like_toggle(text),
  public.article_comment_add(text, text, uuid), public.article_comment_delete(uuid)
from public, anon;
grant execute on function
  public.article_me(), public.article_author_save(jsonb), public.article_draft(uuid),
  public.article_save(uuid, jsonb), public.article_submit(uuid), public.article_withdraw(uuid),
  public.article_delete(uuid), public.article_like_toggle(text),
  public.article_comment_add(text, text, uuid), public.article_comment_delete(uuid)
to authenticated;

-- ---------------------------------------------------------------------
-- AI pipeline RPCs (service_role only — called by the article-review
-- edge function after it has verified the caller's JWT itself)
-- ---------------------------------------------------------------------
create or replace function public.article_ai_input(p_id uuid, p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a therapist_private.articles;
begin
  select * into a from therapist_private.articles where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if a.author_id <> p_uid and not therapist_private.is_owner(p_uid) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'id', a.id, 'status', a.status, 'title', a.title, 'excerpt', a.excerpt,
    'content_text', left(a.content_text, 60000), 'word_count', a.word_count,
    'category', (select name from therapist_private.article_categories where slug = a.category),
    'tags', to_jsonb(a.tags), 'refs', a.refs,
    'seo_title', a.seo_title, 'meta_description', a.meta_description, 'focus_keyword', a.focus_keyword,
    'author_verified', therapist_private.is_verified_pro(a.author_id),
    'author_credentials', (select credentials from therapist_private.article_authors where user_id = a.author_id));
end $$;

create or replace function public.article_ai_store(p_id uuid, p_review jsonb, p_score integer, p_decision text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  a therapist_private.articles;
  trusted boolean;
  outcome text;
begin
  if p_decision not in ('pass', 'review', 'reject') or p_score not between 0 and 100 then raise exception 'invalid'; end if;
  select * into a from therapist_private.articles where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if a.status <> 'submitted' then return jsonb_build_object('status', a.status, 'outcome', 'skipped'); end if;
  update therapist_private.articles set
    ai_review = p_review, ai_score = p_score, ai_decision = p_decision, ai_reviewed_at = now(), updated_at = now()
  where id = p_id;
  select coalesce(au.trusted, false) into trusted from therapist_private.article_authors au where au.user_id = a.author_id;
  if p_decision = 'reject' then
    update therapist_private.articles set status = 'changes_requested',
      editor_note = left('بررسی هوشمند: ' || coalesce(p_review->>'summary_fa', 'مقاله نیاز به اصلاح دارد.'), 2000)
    where id = p_id;
    outcome := 'returned';
  elsif trusted and p_decision = 'pass' and p_score >= 80 then
    perform therapist_private.article_publish(p_id, null, 'auto_published');
    outcome := 'published';
  else
    update therapist_private.articles set status = 'in_review' where id = p_id;
    outcome := 'queued';
  end if;
  insert into therapist_private.article_events (article_id, kind, note)
  values (p_id, 'ai_' || outcome, 'score=' || p_score || ' decision=' || p_decision);
  return jsonb_build_object('status', (select status from therapist_private.articles where id = p_id), 'outcome', outcome);
end $$;

create or replace function public.article_ai_assist_input(p_id uuid, p_uid uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  a therapist_private.articles;
  used integer;
begin
  select * into a from therapist_private.articles where id = p_id and author_id = p_uid;
  if not found then raise exception 'not_found'; end if;
  insert into therapist_private.article_ai_usage (user_id) values (p_uid)
  on conflict (user_id, day) do update set uses = therapist_private.article_ai_usage.uses + 1
  returning uses into used;
  if used > 15 then raise exception 'quota_exceeded'; end if;
  return jsonb_build_object(
    'title', a.title, 'excerpt', a.excerpt, 'content_text', left(a.content_text, 30000),
    'category', (select name from therapist_private.article_categories where slug = a.category),
    'tags', to_jsonb(a.tags), 'focus_keyword', a.focus_keyword, 'remaining', 15 - used);
end $$;

create or replace function public.article_comment_ai_input(p_id uuid, p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c therapist_private.article_comments;
begin
  select * into c from therapist_private.article_comments where id = p_id;
  if not found or c.status <> 'pending' then raise exception 'not_found'; end if;
  if c.user_id <> p_uid and not therapist_private.is_owner(p_uid) then raise exception 'forbidden'; end if;
  return jsonb_build_object('body', c.body,
    'article_title', (select live->>'title' from therapist_private.articles where id = c.article_id));
end $$;

create or replace function public.article_comment_ai_store(p_id uuid, p_decision text, p_flags jsonb)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v_status text;
begin
  v_status := case p_decision when 'approve' then 'approved' when 'reject' then 'rejected' else 'pending' end;
  update therapist_private.article_comments set status = v_status, ai_flags = p_flags
  where id = p_id and status = 'pending';
  return v_status;
end $$;

revoke all on function
  public.article_ai_input(uuid, uuid), public.article_ai_store(uuid, jsonb, integer, text),
  public.article_ai_assist_input(uuid, uuid),
  public.article_comment_ai_input(uuid, uuid), public.article_comment_ai_store(uuid, text, jsonb)
from public, anon, authenticated;
grant execute on function
  public.article_ai_input(uuid, uuid), public.article_ai_store(uuid, jsonb, integer, text),
  public.article_ai_assist_input(uuid, uuid),
  public.article_comment_ai_input(uuid, uuid), public.article_comment_ai_store(uuid, text, jsonb)
to service_role;

-- ---------------------------------------------------------------------
-- Owner moderation RPCs (Operations panel — therapist_private.actor(true))
-- ---------------------------------------------------------------------
create or replace function public.panah_articles(p_state text default '', p_term text default '', p_page integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  t text := lower(left(trim(coalesce(p_term, '')), 100));
  pg integer := greatest(0, least(coalesce(p_page, 0), 100000));
begin
  perform therapist_private.actor(true);
  return (
    with m as materialized (
      select a.*, au.display_name, au.trusted, au.banned, au.slug author_slug,
        therapist_private.is_verified_pro(a.author_id) verified, p.email
      from therapist_private.articles a
      left join therapist_private.article_authors au on au.user_id = a.author_id
      left join public.profiles p on p.id = a.author_id
      where (coalesce(p_state, '') = ''
             or (p_state = 'queue' and a.status in ('submitted', 'in_review'))
             or (p_state = 'live' and a.live is not null)
             or a.status = p_state)
        and (t = '' or strpos(lower(concat_ws(' ', a.title, a.live->>'title', au.display_name, p.email, a.slug)), t) > 0)
    )
    select jsonb_build_object(
      'counts', (select jsonb_build_object(
          'submitted', count(*) filter (where status = 'submitted'),
          'in_review', count(*) filter (where status = 'in_review'),
          'live', count(*) filter (where live is not null),
          'changes_requested', count(*) filter (where status = 'changes_requested'),
          'draft', count(*) filter (where status = 'draft'),
          'rejected', count(*) filter (where status = 'rejected'),
          'pending_comments', (select count(*) from therapist_private.article_comments where status = 'pending'))
        from therapist_private.articles),
      'count', (select count(*) from m),
      'rows', coalesce((select jsonb_agg(jsonb_build_object(
          'id', x.id, 'title', coalesce(nullif(x.title, ''), x.live->>'title'), 'slug', x.slug, 'status', x.status,
          'is_live', x.live is not null, 'ai_score', x.ai_score, 'ai_decision', x.ai_decision,
          'word_count', x.word_count, 'views', x.views, 'likes', x.likes,
          'submitted_at', x.submitted_at, 'updated_at', x.updated_at, 'published_at', x.published_at,
          'author', jsonb_build_object('id', x.author_id, 'name', x.display_name, 'email', x.email, 'slug', x.author_slug,
            'verified', x.verified, 'trusted', coalesce(x.trusted, false), 'banned', coalesce(x.banned, false))))
        from (select * from m order by
                case when m.status in ('submitted', 'in_review') then 0 else 1 end,
                coalesce(m.submitted_at, m.updated_at) desc
              limit 30 offset pg * 30) x), '[]'::jsonb)));
end $$;

create or replace function public.panah_article(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a therapist_private.articles;
begin
  perform therapist_private.actor(true);
  select * into a from therapist_private.articles where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'id', a.id, 'slug', a.slug, 'status', a.status, 'is_live', a.live is not null,
    'title', a.title, 'excerpt', a.excerpt, 'body', a.body, 'word_count', a.word_count,
    'cover_url', a.cover_url, 'cover_alt', a.cover_alt,
    'category', a.category, 'category_name', (select name from therapist_private.article_categories where slug = a.category),
    'tags', to_jsonb(a.tags), 'refs', a.refs,
    'seo_title', a.seo_title, 'meta_description', a.meta_description, 'focus_keyword', a.focus_keyword,
    'ai_review', a.ai_review, 'ai_score', a.ai_score, 'ai_decision', a.ai_decision, 'ai_reviewed_at', a.ai_reviewed_at,
    'editor_note', a.editor_note, 'submitted_at', a.submitted_at, 'published_at', a.published_at,
    'live_title', a.live->>'title', 'views', a.views, 'likes', a.likes,
    'author', (select jsonb_build_object('id', au.user_id, 'name', au.display_name, 'slug', au.slug, 'bio', au.bio,
        'credentials', au.credentials, 'trusted', au.trusted, 'banned', au.banned,
        'verified', therapist_private.is_verified_pro(au.user_id),
        'email', (select email from public.profiles where id = au.user_id),
        'published_count', (select count(*) from therapist_private.articles x where x.author_id = au.user_id and x.live is not null))
      from therapist_private.article_authors au where au.user_id = a.author_id),
    'events', coalesce((select jsonb_agg(jsonb_build_object('kind', e.kind, 'note', e.note, 'created_at', e.created_at) order by e.created_at desc)
      from (select * from therapist_private.article_events e0 where e0.article_id = a.id order by e0.created_at desc limit 50) e), '[]'::jsonb));
end $$;

create or replace function public.panah_article_decide(p_id uuid, p_action text, p_note text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  who uuid := therapist_private.actor(true);
  a therapist_private.articles;
  v_note text := left(trim(coalesce(p_note, '')), 2000);
begin
  select * into a from therapist_private.articles where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if p_action = 'publish' then
    if a.status not in ('submitted', 'in_review') then raise exception 'invalid_state'; end if;
    perform therapist_private.article_publish(p_id, who, 'published');
  elsif p_action in ('changes', 'reject') then
    if length(v_note) < 5 then raise exception 'note_required'; end if;
    if a.status not in ('submitted', 'in_review') then raise exception 'invalid_state'; end if;
    update therapist_private.articles set
      status = case when p_action = 'changes' then 'changes_requested' else 'rejected' end,
      editor_note = v_note, updated_at = now()
    where id = p_id;
    insert into therapist_private.article_events (article_id, actor_id, kind, note)
    values (p_id, who, case when p_action = 'changes' then 'changes_requested' else 'rejected' end, v_note);
  elsif p_action = 'unpublish' then
    if length(v_note) < 5 then raise exception 'note_required'; end if;
    if a.live is null then raise exception 'invalid_state'; end if;
    update therapist_private.articles set live = null, live_search = null, pub_category = null, pub_tags = null,
      status = case when status = 'published' then 'changes_requested' else status end,
      editor_note = v_note, updated_at = now()
    where id = p_id;
    insert into therapist_private.article_events (article_id, actor_id, kind, note) values (p_id, who, 'unpublished', v_note);
  elsif p_action = 'rereview' then
    if a.status <> 'in_review' then raise exception 'invalid_state'; end if;
    update therapist_private.articles set status = 'submitted', updated_at = now() where id = p_id;
    insert into therapist_private.article_events (article_id, actor_id, kind) values (p_id, who, 'rereview');
  else
    raise exception 'invalid';
  end if;
  insert into therapist_private.ops_log (actor_id, event, target, note)
  values (who, 'articles/' || p_action, p_id::text, coalesce(nullif(v_note, ''), left(coalesce(a.title, ''), 200)));
  return jsonb_build_object('status', (select status from therapist_private.articles where id = p_id));
end $$;

create or replace function public.panah_article_author(p_user uuid, p_trusted boolean, p_banned boolean, p_reason text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare who uuid := therapist_private.actor(true);
begin
  if coalesce(length(trim(p_reason)), 0) < 3 then raise exception 'reason'; end if;
  update therapist_private.article_authors set trusted = coalesce(p_trusted, trusted), banned = coalesce(p_banned, banned), updated_at = now()
  where user_id = p_user;
  if not found then raise exception 'not_found'; end if;
  insert into therapist_private.ops_log (actor_id, event, target, note)
  values (who, 'articles/author', p_user::text,
          left('trusted=' || coalesce(p_trusted::text, '-') || ' banned=' || coalesce(p_banned::text, '-') || ' · ' || trim(p_reason), 400));
end $$;

create or replace function public.panah_article_comments(p_state text default 'pending', p_page integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform therapist_private.actor(true);
  return jsonb_build_object('rows', coalesce((select jsonb_agg(jsonb_build_object(
      'id', c.id, 'body', c.body, 'status', c.status, 'ai_flags', c.ai_flags, 'created_at', c.created_at,
      'article_title', a.live->>'title', 'article_slug', a.slug,
      'author_name', coalesce(au.display_name, p.full_name, 'کاربر'), 'author_email', p.email) order by c.created_at desc)
    from (select * from therapist_private.article_comments c0
          where coalesce(p_state, '') = '' or c0.status = p_state
          order by c0.created_at desc limit 30 offset greatest(0, least(coalesce(p_page, 0), 100000)) * 30) c
    join therapist_private.articles a on a.id = c.article_id
    left join therapist_private.article_authors au on au.user_id = c.user_id
    left join public.profiles p on p.id = c.user_id), '[]'::jsonb));
end $$;

create or replace function public.panah_article_comment_decide(p_id uuid, p_action text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare who uuid := therapist_private.actor(true);
begin
  if p_action = 'delete' then
    delete from therapist_private.article_comments where id = p_id;
  elsif p_action in ('approve', 'reject') then
    update therapist_private.article_comments set status = case when p_action = 'approve' then 'approved' else 'rejected' end
    where id = p_id;
  else raise exception 'invalid'; end if;
  if not found then raise exception 'not_found'; end if;
  insert into therapist_private.ops_log (actor_id, event, target, note) values (who, 'articles/comment-' || p_action, p_id::text, p_action);
end $$;

-- Update panah_ops summary to include pending articles + comments count for Operations dashboard
create or replace function public.panah_ops(area text,term text default '',filter_state text default '',page_no integer default 0,
 since_date date default null,until_date date default null)
returns jsonb language plpgsql security definer stable set search_path='' as $$
declare
 lo timestamptz := coalesce(since_date::timestamp at time zone 'Asia/Tehran','-infinity');
 hi timestamptz := coalesce((until_date+1)::timestamp at time zone 'Asia/Tehran','infinity');
begin
 perform therapist_private.actor(true);
 if area='summary' then
 return jsonb_build_object(
 'payments',(select count(*) from public.booking_payments where created_at>=lo and created_at<hi),
 'confirmed',(select count(*) from public.booking_payments where status='confirmed' and created_at>=lo and created_at<hi),
 'total',(select coalesce(sum(fee_toman),0) from public.booking_payments where status='confirmed' and created_at>=lo and created_at<hi),
 'clients',(select count(*) from therapist_private.ops_rows where section='clients' and stamp>=lo and stamp<hi),
 'team',(select count(*) from public.psychologists where status='active'),
 'visits',(select count(*) from public.appointment_slots where starts_at>=lo and starts_at<hi and client_id is not null),
 'tests',(select count(*) from public.assessment_results where completed_at>=lo and completed_at<hi),
 'contracts',(select count(*) from public.contracts where created_at>=lo and created_at<hi),
 'review',(select count(*) from public.booking_payments where status in ('review','late')),
 'bank',(select count(*) from therapist_private.requests where status='pending'),
 'manual',(select count(*) from therapist_private.ops_rows where section='gateways' and state='manual'),
 'bugs',(select count(*) from therapist_private.bug_reports where status in ('open','in_progress')),
 'tickets',(select count(*) from therapist_private.support_tickets where status='open'),
 'articles_queue',(select count(*) from therapist_private.articles where status in ('submitted','in_review')) +
   (select count(*) from therapist_private.article_comments where status='pending'),
 'articles_live',(select count(*) from therapist_private.articles where live is not null and published_at>=lo and published_at<hi),
 'trend',(select jsonb_agg(t order by t.day) from (
 select (created_at at time zone 'Asia/Tehran')::date as day,count(*) n,sum(fee_toman) total from public.booking_payments
 where status='confirmed' and created_at>=lo and created_at<hi group by 1 order by 1 desc limit 10) t));
 elsif area='site' then
 return (select jsonb_object_agg(key,value) from therapist_private.site_controls);
 elsif area='tests' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(t order by t.amount desc) from (
 select test_type id,test_type title,count(*) amount,count(distinct user_id)::text ref,max(completed_at) stamp
 from public.assessment_results where completed_at>=lo and completed_at<hi group by 1,2) t),'[]'));
 elsif area='income' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(t order by t.amount desc) from (
 select s.psychologist_id id,p.full_name title,count(*)::text ref,sum(b.fee_toman) amount from public.booking_payments b
 join public.appointment_slots s on s.id=b.slot_id join public.psychologists p on p.id=s.psychologist_id
 where b.status='confirmed' and b.created_at>=lo and b.created_at<hi group by 1,2) t),'[]'));
 end if;
 return (with matches as materialized (
 select * from therapist_private.ops_rows r where section=area
 and (stamp is null or (stamp>=lo and stamp<hi))
 and (filter_state='' or state=filter_state or (filter_state='attention' and state in ('review','late')))
 and (term='' or strpos(lower(concat_ws(' ',title,detail,ref,id)),lower(left(trim(term),100)))>0))
 select jsonb_build_object('count',(select count(*) from matches),'rows',coalesce((select jsonb_agg(t) from
 (select * from matches order by stamp desc,id limit 30 offset greatest(0,least(page_no,100000))*30) t),'[]')));
end $$;

revoke all on function
  public.panah_articles(text, text, integer), public.panah_article(uuid),
  public.panah_article_decide(uuid, text, text), public.panah_article_author(uuid, boolean, boolean, text),
  public.panah_article_comments(text, integer), public.panah_article_comment_decide(uuid, text)
from public, anon;
grant execute on function
  public.panah_articles(text, text, integer), public.panah_article(uuid),
  public.panah_article_decide(uuid, text, text), public.panah_article_author(uuid, boolean, boolean, text),
  public.panah_article_comments(text, integer), public.panah_article_comment_decide(uuid, text)
to authenticated;

-- ---------------------------------------------------------------------
-- Storage: public bucket for article covers / inline images / avatars.
-- Uploads are restricted to the caller's own folder (<uid>/...).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('article-images', 'article-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "article images: upload to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'article-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "article images: delete own"
on storage.objects for delete to authenticated
using (bucket_id = 'article-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
