import React, { useEffect, useState } from 'react';
import { AppSettings, AppView, Story, StoryInput } from './types/story';
import { FREE_STORY_LIMIT } from './data/themes';
import { generateBedtimeStory } from './services/storyGenerator';
import {
  loadGeneratedCount,
  loadIsPro,
  loadSettings,
  loadStories,
  saveGeneratedCount,
  saveIsPro,
  saveSettings,
  saveStories,
} from './utils/storage';
import { StarfieldBackground } from './components/StarfieldBackground';
import { Header } from './components/Header';
import { StoryCreator } from './components/StoryCreator';
import { StoryReader } from './components/StoryReader';
import { StoryArchive } from './components/StoryArchive';
import { ProModal } from './components/ProModal';
import { SettingsModal } from './components/SettingsModal';
import { PrintableBooklet } from './components/PrintableBooklet';
import { useLullabyAudio } from './hooks/useLullabyAudio';

const INITIAL_INPUT: StoryInput = {
  cocukAdi: '',
  yas: 5,
  gununOlayi: '',
  tema: 'uzay',
};

export function App() {
  const [view, setView] = useState<AppView>('creator');
  const [input, setInput] = useState<StoryInput>(INITIAL_INPUT);
  const [stories, setStories] = useState<Story[]>(() => loadStories());
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [printStory, setPrintStory] = useState<Story | null>(null);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [generatedCount, setGeneratedCount] = useState<number>(() => loadGeneratedCount());
  const [isPro, setIsPro] = useState<boolean>(() => loadIsPro());

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProOpen, setIsProOpen] = useState(false);

  const remainingFree = Math.max(0, FREE_STORY_LIMIT - generatedCount);
  const lullaby = useLullabyAudio(
    settings.lullabyEnabled,
    settings.lullabyVolume,
    settings.lullabyTrack
  );

  const handleToggleLullaby = () => {
    if (lullaby.isPlaying) {
      lullaby.stop();
      updateSettings({ lullabyEnabled: false });
    } else {
      updateSettings({ lullabyEnabled: true });
      setTimeout(() => {
        lullaby.start();
      }, 30);
    }
  };

  useEffect(() => {
    saveStories(stories);
  }, [stories]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveGeneratedCount(generatedCount);
  }, [generatedCount]);

  useEffect(() => {
    saveIsPro(isPro);
  }, [isPro]);

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const handleGenerate = async (customInput?: StoryInput) => {
    const targetInput = customInput || input;
    setError(null);
    setNotice(null);

    if (!targetInput.cocukAdi.trim() || !targetInput.gununOlayi.trim()) {
      setError('Lütfen çocuğun adını ve günün küçük olayını yazın.');
      return;
    }

    // Ücretsiz 2 masal limiti kontrolü (hızlı örnek presetleri de dahil edebiliriz; normalde Pro modali açılır)
    if (!isPro && generatedCount >= FREE_STORY_LIMIT && !customInput) {
      setIsProOpen(true);
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateBedtimeStory(targetInput, settings.apiKey);
      setActiveStory(result.story);
      setStories((prev) => [result.story, ...prev]);
      if (!customInput) {
        setGeneratedCount((c) => c + 1);
      }
      if (result.warning) {
        setNotice(result.warning);
      }
      setView('reader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Masal oluşturulurken bir hata oluştu.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenStory = (story: Story) => {
    setActiveStory(story);
    setNotice(null);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteStory = (id: string) => {
    setStories((prev) => prev.filter((s) => s.id !== id));
    if (activeStory?.id === id) {
      setActiveStory(null);
      setView('archive');
    }
  };

  const handlePrintPdf = (story: Story) => {
    setPrintStory(story);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const hasApiKey = Boolean(settings.apiKey.trim() || import.meta.env.VITE_GEMINI_API_KEY);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <StarfieldBackground />

      {/* Sıcak Gece Işığı Filtresi */}
      {settings.nightLight && <div className="night-light-overlay no-print" />}

      <div className="no-print relative z-10 flex min-h-screen flex-col">
        <Header
          currentView={view}
          onNavigate={setView}
          remainingFree={remainingFree}
          isPro={isPro}
          archiveCount={stories.length}
          nightLight={settings.nightLight}
          onToggleNightLight={() => updateSettings({ nightLight: !settings.nightLight })}
          lullabyPlaying={lullaby.isPlaying}
          onToggleLullaby={handleToggleLullaby}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenPro={() => setIsProOpen(true)}
        />

        <main className="safe-bottom flex-1">
          {view === 'creator' && (
            <StoryCreator
              input={input}
              onChange={setInput}
              onGenerate={handleGenerate}
              isGenerating={isGenerating}
              error={error}
              hasApiKey={hasApiKey}
            />
          )}

          {view === 'reader' && activeStory && (
            <StoryReader
              story={activeStory}
              settings={settings}
              onUpdateSettings={updateSettings}
              lullabyPlaying={lullaby.isPlaying}
              onStartLullaby={() => {
                if (!settings.lullabyEnabled) updateSettings({ lullabyEnabled: true });
                lullaby.start();
              }}
              onToggleLullaby={handleToggleLullaby}
              onBack={() => setView('creator')}
              onPrintPdf={() => handlePrintPdf(activeStory)}
              onNewStory={() => setView('creator')}
              notice={notice}
            />
          )}

          {view === 'archive' && (
            <StoryArchive
              stories={stories}
              onOpenStory={handleOpenStory}
              onDeleteStory={handleDeleteStory}
              onPrintStory={handlePrintPdf}
              onBack={() => setView('creator')}
            />
          )}
        </main>

        <footer className="border-t border-white/6 py-4 text-center text-[11px] text-[#7F86A4]">
          YıldızMasal · Gece dostu uyku masalı kitabı · Web, PWA &amp; Mobil hazır
        </footer>
      </div>

      {/* Yazdırılabilir A5 PDF Kitapçık Görünümü */}
      <PrintableBooklet story={printStory || activeStory} />

      {/* Pro Abonelik Modalı */}
      <ProModal
        isOpen={isProOpen}
        isPro={isPro}
        remainingFree={remainingFree}
        onClose={() => setIsProOpen(false)}
        onToggleProDemo={() => {
          setIsPro((prev) => !prev);
          setIsProOpen(false);
        }}
      />

      {/* Ayarlar Modalı */}
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
