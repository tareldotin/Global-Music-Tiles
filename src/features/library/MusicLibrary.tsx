import { useMemo, useState } from 'react';
import {
  Globe2,
  Music,
  Play,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GlassCard } from '../../components/ui/GlassCard';
import { GradeBadge } from '../../components/ui/GradeBadge';
import { NeonButton } from '../../components/ui/NeonButton';
import {
  filterSongs,
  getDistinctCountries,
  getDistinctLanguages,
} from '../../data/songCatalog';
import { DIFFICULTY_META, REGION_LABELS, formatDuration } from '../../data/taxonomy';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import type { RegionKey, SongMetadata } from '../../types/song';
import { LocalAudioImportModal } from '../local-import/LocalAudioImportModal';
import { SongSelectModal } from './SongSelectModal';

export function MusicLibrary() {
  const songs = useLibraryStore((s) => s.songs);
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const selectedRegion = useLibraryStore((s) => s.selectedRegion);
  const selectedLanguage = useLibraryStore((s) => s.selectedLanguage);
  const selectedCountry = useLibraryStore((s) => s.selectedCountry);
  const onlyUserTracks = useLibraryStore((s) => s.onlyUserTracks);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);
  const setSelectedRegion = useLibraryStore((s) => s.setSelectedRegion);
  const setSelectedLanguage = useLibraryStore((s) => s.setSelectedLanguage);
  const setSelectedCountry = useLibraryStore((s) => s.setSelectedCountry);
  const setOnlyUserTracks = useLibraryStore((s) => s.setOnlyUserTracks);
  const clearFilters = useLibraryStore((s) => s.clearFilters);
  const removeUserTrack = useLibraryStore((s) => s.removeUserTrack);

  const bests = usePlayerStore((s) => s.bests);

  const [inspectingSong, setInspectingSong] = useState<SongMetadata | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const languages = useMemo(() => getDistinctLanguages(songs), [songs]);
  const countries = useMemo(() => getDistinctCountries(songs), [songs]);

  const filteredSongs = useMemo(
    () =>
      filterSongs(songs, {
        query: searchQuery,
        region: selectedRegion,
        language: selectedLanguage,
        country: selectedCountry,
        onlyUserImported: onlyUserTracks,
      }),
    [songs, searchQuery, selectedRegion, selectedLanguage, selectedCountry, onlyUserTracks],
  );

  const getHighestBestForSong = (songId: string) => {
    const matches = Object.values(bests).filter((b) => b.songId === songId);
    if (matches.length === 0) return null;
    return matches.sort((a, b) => b.bestScore - a.bestScore)[0];
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Global Music Library</h1>
          <p className="text-xs text-slate-300">
            Browse legally cleared world tracks by country, language, or import your own audio.
          </p>
        </div>
        <NeonButton variant="primary" size="md" onClick={() => setShowImportModal(true)}>
          <Upload className="h-4 w-4" />
          Import Local Audio
        </NeonButton>
      </div>

      {/* Search & Filter Controls */}
      <GlassCard className="space-y-3 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs, artists, countries, languages, or styles..."
            className="w-full rounded-xl border border-white/15 bg-black/40 py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-400 outline-none focus:border-cyan-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          <select
            aria-label="Filter by region"
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value as RegionKey | 'all')}
            className="rounded-xl border border-white/15 bg-[#090d22] px-3 py-2 text-xs font-medium text-slate-200 outline-none focus:border-cyan-400"
          >
            <option value="all">All Regions</option>
            {Object.entries(REGION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by country"
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#090d22] px-3 py-2 text-xs font-medium text-slate-200 outline-none focus:border-cyan-400"
          >
            <option value="all">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by language"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#090d22] px-3 py-2 text-xs font-medium text-slate-200 outline-none focus:border-cyan-400"
          >
            <option value="all">All Languages</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyUserTracks(!onlyUserTracks)}
              className={`flex-1 cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                onlyUserTracks
                  ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              My Tracks Only
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
            >
              Reset
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          Showing <strong className="text-white">{filteredSongs.length}</strong> of {songs.length}{' '}
          tracks
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-300/90">
          <ShieldCheck className="h-3.5 w-3.5" />
          100% Cleared / User-Authorized Audio
        </span>
      </div>

      {/* Song Grid */}
      {filteredSongs.length === 0 ? (
        <GlassCard className="p-10 text-center">
          <Music className="mx-auto h-10 w-10 text-slate-500" />
          <h3 className="mt-3 text-base font-bold text-white">No matching tracks found</h3>
          <p className="mt-1 text-xs text-slate-400">
            Try clearing your search filters or importing a local audio track.
          </p>
          <NeonButton variant="secondary" size="sm" className="mt-4" onClick={clearFilters}>
            Clear All Filters
          </NeonButton>
        </GlassCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSongs.map((song) => {
            const best = getHighestBestForSong(song.id);
            return (
              <GlassCard
                key={song.id}
                className="group flex flex-col justify-between overflow-hidden transition-all hover:border-cyan-400/45"
              >
                <div>
                  {/* Cover art header */}
                  <div
                    className="relative flex h-28 flex-col justify-between p-4"
                    style={{
                      background: `linear-gradient(135deg, ${song.coverGradient[0]}40, ${song.coverGradient[1]}66)`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Globe2 className="h-3 w-3 text-cyan-300" />
                        {song.countryCode} · {song.country}
                      </span>
                      <span className="rounded-full border border-white/20 bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                        {song.language}
                      </span>
                    </div>

                    <div className="flex items-end justify-between">
                      <span className="rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        {song.licenseType}
                      </span>
                      {best && <GradeBadge grade={best.bestGrade} />}
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-2 p-4">
                    <div>
                      <h3 className="font-display truncate text-base font-bold text-white">
                        {song.title}
                      </h3>
                      <p className="truncate text-xs text-slate-400">
                        {song.artist} · {song.genre}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-300">
                      <span>{song.bpm} BPM</span>
                      <span>•</span>
                      <span>{formatDuration(song.durationSec)}</span>
                      {best && (
                        <>
                          <span>•</span>
                          <span className="text-cyan-300">
                            Best {best.bestScore.toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Available difficulties */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(Object.keys(song.difficulties) as Array<keyof typeof DIFFICULTY_META>).map(
                        (diffKey) => (
                          <span
                            key={diffKey}
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${DIFFICULTY_META[diffKey].badgeClass}`}
                          >
                            {DIFFICULTY_META[diffKey].label}
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                </div>

                {/* Action footer */}
                <div className="flex items-center gap-2 border-t border-white/10 p-3">
                  <NeonButton
                    className="flex-1"
                    size="sm"
                    onClick={() => setInspectingSong(song)}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Select & Play
                  </NeonButton>
                  {song.isUserImported && (
                    <button
                      type="button"
                      title="Delete imported track"
                      onClick={() => void removeUserTrack(song.id)}
                      className="cursor-pointer rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {inspectingSong && (
        <SongSelectModal song={inspectingSong} onClose={() => setInspectingSong(null)} />
      )}

      {showImportModal && (
        <LocalAudioImportModal onClose={() => setShowImportModal(false)} />
      )}
    </div>
  );
}
