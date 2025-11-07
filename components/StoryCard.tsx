import React from 'react';
import type { Story } from '../types';
import PlayIcon from './icons/PlayIcon';
import StopIcon from './icons/StopIcon';

interface StoryCardProps {
    story: Story;
    onAudioToggle: () => void;
    isAudioLoading: boolean;
    isPlaying: boolean;
}

const StoryCard: React.FC<StoryCardProps> = ({ story, onAudioToggle, isAudioLoading, isPlaying }) => {
    return (
        <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-2xl shadow-lg animate-fade-in w-full">
            <h2 className="text-2xl sm:text-3xl font-bold text-sky-800 mb-4 text-center">{story.titulo}</h2>
            <div className="w-full flex justify-center mb-6">
                <button
                    onClick={onAudioToggle}
                    disabled={isAudioLoading}
                    className="bg-sky-500 text-white rounded-full p-4 hover:bg-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-300 transition-all duration-300 ease-in-out disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center w-16 h-16"
                    aria-label={isPlaying ? "Detener narración" : "Reproducir narración"}
                >
                    {isAudioLoading ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                    ) : isPlaying ? (
                        <StopIcon />
                    ) : (
                        <PlayIcon />
                    )}
                </button>
            </div>
            <div className="text-gray-700 text-base sm:text-lg leading-relaxed max-h-[45vh] sm:max-h-[50vh] overflow-y-auto pr-2">
                {story.contenido.split('\n').map((paragraph, index) => (
                    <p key={index} className="mb-4">{paragraph}</p>
                ))}
                 {story.imagenUrl && (
                    <div className="mt-6">
                        <img 
                            src={story.imagenUrl} 
                            alt={`Ilustración para "${story.titulo}"`} 
                            className="rounded-lg shadow-md w-full object-cover" 
                        />
                        <p className="text-xs text-gray-500 italic text-center mt-2">Imagen generada por IA</p>
                    </div>
                )}
                {story.bibliografia && (
                    <div className="mt-6 pt-4 border-t border-gray-300">
                        <h4 className="font-bold text-sm text-sky-800 mb-2">Bibliografía</h4>
                        <p className="text-sm text-gray-600 italic">{story.bibliografia}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StoryCard;