import { useState } from 'react';
import { FileAudio2, ShieldAlert, Sparkles, Upload, X } from 'lucide-react';
import { generateChartFromAudioBuffer } from '../../audio/onsetDetector';
import { unlockSharedAudioContext } from '../../audio/soundEffects';
import { NeonButton } from '../../components/ui/NeonButton';
import { DIFFICULTY_ORDER } from '../../data/taxonomy';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import type { BeatmapChart } from '../../types/beatmap';
import type { DifficultyKey, DifficultySpec, RegionKey, SongMetadata } from '../../types/song';

interface LocalAudioImportModalProps {
  onClose: () => void;
}

export function LocalAudioImportModal({ onClose }: LocalAudioImportModalProps) {
  const addUserTrack = useLibraryStore((s) => s.addUserTrack);
  const evaluateUserTrackAchievement = usePlayerStore((s) => s.evaluateUserTrackAchievement);
  const currentUserTrackCount = useLibraryStore((s) => Object.keys(s.userTrackRecords).length);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('Local Track');
  const [country, setCountry] = useState('Global');
  const [language, setLanguage] = useState('Instrumental');
  const [authorized, setAuthorized] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (selected: File | null) => {
    setError(null);
    setFile(selected);
    if (selected && !title) {
      const stripped = selected.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(stripped);
    }
  };

  const handleImport = async () => {
    if (!file || !authorized) return;
    setAnalyzing(true);
    setError(null);

    try {
      const ctx = await unlockSharedAudioContext();
      const buffer = await file.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(buffer);

      const songId = `user-${Date.now()}`;
      const charts = {} as Record<DifficultyKey, BeatmapChart>;
      const difficulties: Partial<Record<DifficultyKey, DifficultySpec>> = {};
      let detectedBpm = 120;

      for (const diff of DIFFICULTY_ORDER) {
        const res = generateChartFromAudioBuffer(audioBuffer, songId, diff);
        charts[diff] = res.chart;
        detectedBpm = res.estimatedBpm;
        difficulties[diff] = {
          level: diff === 'easy' ? 2 : diff === 'normal' ? 4 : diff === 'hard' ? 7 : 9,
          noteCount: res.chart.notes.length,
          scrollSpeed: res.chart.scrollRate ?? 0.7,
        };
      }

      const metadata: SongMetadata = {
        id: songId,
        title: title.trim() || 'My Local Track',
        artist: artist.trim() || 'Local Artist',
        country: country.trim() || 'Global',
        countryCode: (country.trim().slice(0, 2) || 'GL').toUpperCase(),
        region: 'global' as RegionKey,
        language: language.trim() || 'Instrumental',
        genre: 'User-Authorized Audio',
        bpm: detectedBpm,
        durationSec: Math.round(audioBuffer.duration * 10) / 10,
        coverGradient: ['#FF2EF5', '#00F0FF'],
        accentColor: '#FF2EF5',
        audioUrl: '',
        licenseType: 'User-Authorized',
        attributionText:
          'Private local audio authorized by player. Stored strictly in device IndexedDB and never uploaded.',
        isUserImported: true,
        tags: ['local', 'custom', 'user-track'],
        difficulties,
      };

      await addUserTrack({
        id: songId,
        metadata,
        audioBlob: file,
        charts,
        createdAt: Date.now(),
      });

      await evaluateUserTrackAchievement(currentUserTrackCount + 1);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not decode audio file: ${err.message}`
          : 'Unable to decode this audio file in your browser.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Import User-Authorized Local Audio"
    >
      <div className="glass-panel neon-border-magenta w-full max-w-lg rounded-3xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
              <FileAudio2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">
                Import Local Audio
              </h2>
              <p className="text-xs text-slate-400">
                Play songs you own locally with automatic beat-peak charting
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="cursor-pointer rounded-full bg-white/5 p-2 text-slate-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-400/45 bg-cyan-500/5 p-5 text-center hover:bg-cyan-500/10">
            <Upload className="h-6 w-6 text-cyan-300" />
            <span className="mt-2 text-xs font-semibold text-white">
              {file ? file.name : 'Choose .mp3, .wav, .ogg, or .m4a file from your device'}
            </span>
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-300">Song Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Track title"
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-300">Artist / Creator</label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-300">Country / Origin</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-300">Language</label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="mt-0.5 accent-cyan-400"
            />
            <span>
              <strong className="inline-flex items-center gap-1">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-300" /> Legal Authorization:
              </strong>{' '}
              I confirm this audio is owned or licensed by me for personal playback. Files stay
              privately in my browser and are never uploaded.
            </span>
          </label>

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <div className="flex justify-end gap-3 pt-1">
            <NeonButton variant="ghost" onClick={onClose}>
              Cancel
            </NeonButton>
            <NeonButton
              disabled={!file || !authorized || analyzing}
              onClick={() => void handleImport()}
            >
              <Sparkles className="h-4 w-4" />
              {analyzing ? 'Analyzing Beats...' : 'Generate Charts & Save'}
            </NeonButton>
          </div>
        </div>
      </div>
    </div>
  );
}
