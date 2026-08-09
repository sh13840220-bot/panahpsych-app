import React, { useState } from 'react';
import { 
  Star, 
  Pin, 
  MessageSquare, 
  Send, 
  ShieldCheck,
  Video,
  MapPin
} from 'lucide-react';
import { Review } from '../types';

interface ReviewsViewProps {
  reviews: Review[];
  onTogglePinReview: (reviewId: string) => void;
  onAddReplyToReview: (reviewId: string, replyText: string) => void;
}

export const ReviewsView: React.FC<ReviewsViewProps> = ({
  reviews,
  onTogglePinReview,
  onAddReplyToReview
}) => {
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');

  const filteredReviews = reviews.filter((r) => {
    if (ratingFilter === 'all') return true;
    return r.rating === ratingFilter;
  });

  const handleSendReply = (reviewId: string) => {
    if (replyText.trim()) {
      onAddReplyToReview(reviewId, replyText);
      setActiveReplyId(null);
      setReplyText('');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Overall Rating & Trust Summary */}
      <div className="glass-panel rounded-[28px] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-[28px] bg-[#8FA89B]/15 backdrop-blur-md border border-[#8FA89B]/25 flex flex-col items-center justify-center text-[#ECECE6]">
            <span className="text-3xl font-extrabold">۴.۹</span>
            <div className="flex text-amber-400 gap-0.5 mt-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-amber-400" />
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#ECECE6]">رضایت‌مندی مراجعین کلینیک پناه</h3>
            <p className="text-xs text-[#A2A59C] max-w-md leading-relaxed">
              تمامی نظرات به صورت تأییدشده پس از برگزاری جلسات توسط مراجعین ثبت شده‌اند. بازخوردها نقش مهمی در سنجش کیفیت درمان ایفا می‌کنند.
            </p>
            <div className="inline-flex items-center gap-2 pt-1 text-xs text-[#8FA89B] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>{reviews.length} نظر تأییدشده در پناه</span>
            </div>
          </div>
        </div>

        {/* Rating Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#A2A59C] font-medium ml-1">فیلتر امتیاز:</span>
          {[
            { id: 'all', label: 'همه' },
            { id: 5, label: '۵ ستاره' },
            { id: 4, label: '۴ ستاره' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setRatingFilter(item.id as any)}
              className={`px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                ratingFilter === item.id
                  ? 'bg-[#8FA89B] text-[#141513] border-[#8FA89B] font-bold'
                  : 'bg-white/5 text-[#A2A59C] border-white/10 hover:bg-white/10 hover:text-[#ECECE6]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Reviews List */}
      <div className="space-y-4">
        {filteredReviews.length === 0 ? (
          <div className="glass-panel rounded-[28px] p-12 text-center max-w-md mx-auto space-y-2">
            <MessageSquare className="w-10 h-10 text-[#8FA89B] mx-auto opacity-60" />
            <p className="text-sm font-semibold text-[#ECECE6]">نظری با این فیلتر یافت نشد</p>
          </div>
        ) : (
          filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className={`glass-panel rounded-[28px] p-5 md:p-6 space-y-4 relative transition-all ${
                rev.isPinned ? 'border border-[#8FA89B]/40 shadow-xs' : ''
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#8FA89B]/15 flex items-center justify-center font-bold text-[#ECECE6] text-sm border border-white/10">
                    {rev.clientDisplayName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-[#ECECE6]">{rev.clientDisplayName}</h4>
                      {rev.isPinned && (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#8FA89B]/20 text-[#8FA89B] font-semibold flex items-center gap-1 border border-[#8FA89B]/30">
                          <Pin className="w-2.5 h-2.5" />
                          سنجاق‌شده در بالای پروفایل
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#A2A59C] mt-0.5">
                      <span>{rev.date}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-medium">
                        {rev.sessionType === 'online' ? (
                          <>
                            <Video className="w-3 h-3 text-[#8FA89B]" />
                            جلسه آنلاین
                          </>
                        ) : (
                          <>
                            <MapPin className="w-3 h-3 text-amber-400" />
                            جلسه حضوری
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Rating & Pin Action */}
                <div className="flex items-center gap-3">
                  <div className="flex text-amber-400 gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-amber-400' : 'text-stone-700'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => onTogglePinReview(rev.id)}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      rev.isPinned
                        ? 'bg-[#8FA89B] text-[#141513]'
                        : 'bg-white/5 hover:bg-white/10 text-[#A2A59C] hover:text-[#ECECE6]'
                    }`}
                    title="سنجاق در بالای پروفایل"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Review Text */}
              <p className="text-xs md:text-sm text-[#ECECE6] leading-relaxed pr-2">
                "{rev.comment}"
              </p>

              {/* Therapist Reply Section */}
              {rev.therapistReply ? (
                <div className="mr-4 p-3.5 rounded-2xl bg-[#8FA89B]/15 border border-[#8FA89B]/25 text-xs space-y-1">
                  <span className="font-bold text-[#8FA89B] block">پاسخ شما (دکتر سارا محمدی):</span>
                  <p className="text-[#ECECE6] leading-relaxed">{rev.therapistReply}</p>
                </div>
              ) : activeReplyId === rev.id ? (
                <div className="mr-4 space-y-2 pt-2">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="پاسخ محترمانه خود را بنویسید..."
                    rows={2}
                    className="w-full p-3 rounded-2xl bg-[#141513] border border-[#8FA89B] text-xs text-[#ECECE6] focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => setActiveReplyId(null)}
                      className="px-3 py-1.5 rounded-xl text-xs text-[#A2A59C] hover:bg-white/5 cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      onClick={() => handleSendReply(rev.id)}
                      className="px-5 py-1.5 rounded-full bg-[#8FA89B] hover:bg-[#738A7E] text-[#141513] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>ارسال پاسخ</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2">
                  <button
                    onClick={() => {
                      setActiveReplyId(rev.id);
                      setReplyText('');
                    }}
                    className="text-xs text-[#8FA89B] hover:text-[#ECECE6] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>ارسال پاسخ روانشناس</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

