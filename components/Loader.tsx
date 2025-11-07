
import React from 'react';

const Loader: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-white"></div>
            <p className="text-white text-lg mt-4">Buscando un trozo de historia...</p>
        </div>
    );
};

export default Loader;
