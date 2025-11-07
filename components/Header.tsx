
import React from 'react';

const Header: React.FC = () => {
    return (
        <header className="w-full max-w-2xl text-center mb-8">
            <h1 className="text-4xl sm:text-5xl font-bold text-white text-shadow" style={{textShadow: '1px 1px 3px rgba(0,0,0,0.2)'}}>
                Historias Argentinas Diarias
            </h1>
            <p className="text-lg text-white/90 mt-2">Un relato para cada día</p>
        </header>
    );
};

export default Header;