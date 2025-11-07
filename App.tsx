import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Story } from './types';
import { generateStory, generateSpeech } from './services/geminiService';
import { decode, decodeAudioData } from './utils/audioUtils';
import Header from './components/Header';
import StoryCard from './components/StoryCard';
import Loader from './components/Loader';
import ChevronLeftIcon from './components/icons/ChevronLeftIcon';
import ChevronRightIcon from './components/icons/ChevronRightIcon';

const App: React.FC = () => {
    const [stories, setStories] = useState<Story[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);

    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
    const audioBufferRef = useRef<AudioBuffer | null>(null);
    
    const touchStartXRef = useRef<number | null>(null);

    const getTodayDateString = () => {
        const today = new Date();
        return today.toISOString().split('T')[0]; // YYYY-MM-DD
    };

    const loadStories = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        const today = getTodayDateString();

        try {
            const storedStoriesJSON = localStorage.getItem('historiasArgentinas');
            const storedStories: Story[] = storedStoriesJSON ? JSON.parse(storedStoriesJSON) : [];

            if (storedStories.length > 0 && storedStories[0].date === today) {
                setStories(storedStories);
            } else {
                const newStoryData = await generateStory();
                if (newStoryData) {
                    const newStory: Story = { ...newStoryData, date: today };
                    const updatedStories = [newStory, ...storedStories];
                    localStorage.setItem('historiasArgentinas', JSON.stringify(updatedStories));
                    setStories(updatedStories);
                } else {
                    if (storedStories.length > 0) {
                        setStories(storedStories)
                    } else {
                        throw new Error("No se pudo generar una nueva historia y no hay historias guardadas.");
                    }
                }
            }
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : "Ocurrió un error desconocido al cargar las historias.");
        } finally {
            setIsLoading(false);
            setCurrentIndex(0);
        }
    }, []);

    useEffect(() => {
        loadStories();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    
    useEffect(() => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        return () => {
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close();
            }
        };
    }, []);

    const stopAudio = useCallback(() => {
        if (sourceNodeRef.current) {
            sourceNodeRef.current.stop();
            sourceNodeRef.current.disconnect();
            sourceNodeRef.current = null;
        }
        setIsPlaying(false);
    }, []);

    // Stop audio when changing story
    useEffect(() => {
        stopAudio();
        audioBufferRef.current = null;
    }, [currentIndex, stopAudio]);


    const playAudio = useCallback(async (text: string) => {
        if (!audioContextRef.current) return;
        if (audioContextRef.current.state === 'suspended') {
            await audioContextRef.current.resume();
        }

        setIsAudioLoading(true);
        try {
            if (!audioBufferRef.current) {
                const audioBase64 = await generateSpeech(text);
                const audioBytes = decode(audioBase64);
                const buffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
                audioBufferRef.current = buffer;
            }

            if (!audioBufferRef.current) return;

            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBufferRef.current;
            source.connect(audioContextRef.current.destination);
            
            source.onended = () => {
                setIsPlaying(false);
                sourceNodeRef.current = null;
            };

            source.start(0);
            sourceNodeRef.current = source;
            setIsPlaying(true);
        } catch (err) {
            console.error("Error al reproducir audio:", err);
            setError("No se pudo reproducir el audio.");
        } finally {
            setIsAudioLoading(false);
        }
    }, []);


    const handleAudioToggle = useCallback(() => {
        if (isPlaying) {
            stopAudio();
        } else if (stories[currentIndex]) {
            playAudio(stories[currentIndex].contenido);
        }
    }, [isPlaying, stories, currentIndex, playAudio, stopAudio]);

    const goToNextStory = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    const goToPreviousStory = () => {
        if (currentIndex < stories.length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };
    
    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartXRef.current = e.targetTouches[0].clientX;
    };
    
    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartXRef.current === null) return;
        const touchEndX = e.changedTouches[0].clientX;
        const deltaX = touchEndX - touchStartXRef.current;
        
        if (Math.abs(deltaX) > 50) { // Swipe threshold
            if (deltaX > 0) { // Swipe right
                goToPreviousStory();
            } else { // Swipe left
                goToNextStory();
            }
        }
        touchStartXRef.current = null;
    };

    const currentStory = stories[currentIndex];

    return (
        <div className="min-h-screen bg-gradient-to-b from-sky-900 to-white text-gray-800 flex flex-col items-center p-4 sm:p-6 md:p-8 overflow-hidden">
            <Header />
            <main className="w-full max-w-2xl flex-grow flex items-center justify-center relative">
                {isLoading ? (
                    <Loader />
                ) : error ? (
                    <div className="bg-white/70 backdrop-blur-sm p-8 rounded-xl shadow-lg text-center">
                        <h2 className="text-xl font-bold text-red-600">Error</h2>
                        <p className="mt-4 text-gray-600">{error}</p>
                        <button
                            onClick={loadStories}
                            className="mt-6 bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Intentar de nuevo
                        </button>
                    </div>
                ) : currentStory ? (
                    <div 
                        className="w-full relative"
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >
                        <button 
                            onClick={goToPreviousStory}
                            disabled={currentIndex >= stories.length - 1}
                            className="absolute top-1/2 -left-4 sm:-left-12 transform -translate-y-1/2 bg-white/50 hover:bg-white/80 rounded-full p-2 disabled:opacity-0 disabled:cursor-default transition-opacity z-10"
                            aria-label="Historia anterior"
                        >
                            <ChevronLeftIcon />
                        </button>

                        <StoryCard
                            story={currentStory}
                            onAudioToggle={handleAudioToggle}
                            isAudioLoading={isAudioLoading}
                            isPlaying={isPlaying}
                        />

                        <button 
                            onClick={goToNextStory}
                            disabled={currentIndex === 0}
                            className="absolute top-1/2 -right-4 sm:-right-12 transform -translate-y-1/2 bg-white/50 hover:bg-white/80 rounded-full p-2 disabled:opacity-0 disabled:cursor-default transition-opacity z-10"
                            aria-label="Historia siguiente (más reciente)"
                        >
                            <ChevronRightIcon />
                        </button>
                    </div>
                ) : (
                    <div className="text-center text-white">
                        <p>No hay historias disponibles.</p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;