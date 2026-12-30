import React, { useEffect, useMemo, useState } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CalendarDays, Moon, Sun } from 'lucide-react';
import '../index.css';
import fixtures from './fixtures.json';
import { Portal } from '../components/Portal';
import { Operations } from '../components/Operations';
import { SupportTicketWidget } from '../components/SupportTicketWidget';
import { createPreviewSupabaseClient, previewAppointments } from './stubClient';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Field,
  IconButton,
  Input,
  PageHeader,
  SegmentedControl,
  StatusPill,
} from '../ui';

function AppPreview() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [tab, setTab] = useState<'kit' | 'portal' | 'owner'>('kit');
  const stubClient = useMemo(() => createPreviewSupabaseClient(), []);
  const [appointments, setAppointments] = useState(previewAppointments);
  const [message, setMessage] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', theme === 'light');
  }, [theme]);

  return (
    <div dir="rtl" className="min-h-screen bg-[var(--pnh-bg)] text-[var(--pnh-text)] pb-16">
      <div className="sticky top-0 z-30 border-b border-[var(--pnh-border)] bg-[var(--pnh-surface-elevated)]/90 backdrop-blur-md">
        <Container className="py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-lg">{fixtures.brand}</span>
            <Badge tone="primary">App UI Kit</Badge>
          </div>
          <div className="flex items-center gap-2">
            <SegmentedControl
              ariaLabel="app preview tab"
              value={tab}
              onChange={setTab}
              items={[
                { id: 'kit', label: fixtures.tabs.kit },
                { id: 'portal', label: fixtures.tabs.portal },
                { id: 'owner', label: fixtures.tabs.owner },
              ]}
            />
            <IconButton
              label={fixtures.toggleTheme}
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </IconButton>
          </div>
        </Container>
      </div>

      <Container className="pt-8 space-y-6">
        <PageHeader
          eyebrow={fixtures.brand}
          title={fixtures.galleryTitle}
          description={fixtures.gallerySubtitle}
        />

        {tab === 'kit' ? (
          <div className="space-y-6">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">{fixtures.labels.primaryBtn}</Button>
                <Button variant="secondary">{fixtures.labels.secondaryBtn}</Button>
                <StatusPill tone="confirmed">{fixtures.labels.confirmed}</StatusPill>
                <StatusPill tone="pending">{fixtures.labels.pending}</StatusPill>
                <StatusPill tone="cancelled">{fixtures.labels.cancelled}</StatusPill>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={fixtures.labels.nameField} htmlFor="app-pv-name">
                  <Input id="app-pv-name" defaultValue={fixtures.sampleTherapist.name} />
                </Field>
                <div className="flex items-center gap-3 pt-4">
                  <Avatar alt={fixtures.sampleTherapist.name} size="md" />
                  <span className="text-sm font-semibold">{fixtures.sampleTherapist.name}</span>
                </div>
              </div>
              <Alert tone="info" title={fixtures.labels.alertTitle}>
                {fixtures.labels.alertBody}
              </Alert>
              <EmptyState
                icon={<CalendarDays className="w-6 h-6" />}
                title={fixtures.labels.emptyTitle}
                description={fixtures.labels.emptyDesc}
              />
            </Card>
          </div>
        ) : tab === 'portal' ? (
          <Portal
            client={stubClient}
            name={fixtures.sampleTherapist.name}
            email="preview@panahpsych.ir"
            theme={theme}
            toggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            logout={() => {}}
            appointments={appointments}
            ready={true}
            onComplete={() => {}}
            message={message}
            dismiss={() => setMessage('')}
            notes={(a) => setMessage(a.clientName || '')}
            start={(a) => setMessage(a.clientName || '')}
            update={(id, status) =>
              setAppointments((prev) =>
                prev.map((item) => (item.id === id ? { ...item, status } : item)),
              )
            }
          />
        ) : (
          <Operations client={stubClient} />
        )}
      </Container>
      {tab !== 'kit' && (
        <SupportTicketWidget
          client={stubClient}
          source={tab === 'owner' ? 'admin' : 'app'}
          defaultContact="preview@panahpsych.ir"
          isAuthenticated={true}
        />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppPreview />
  </StrictMode>,
);
