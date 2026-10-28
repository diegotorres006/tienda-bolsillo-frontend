"use client";

import React, { useState, useEffect } from 'react';

const images = [
  "/1.png",
  "/2.jpg",
  "/3.jpg",
  "/cuenca.jpg"
];

export default function HeroCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 7000); // Cambio más lento (7 segundos)
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ 
      position: 'relative', 
      width: '100%', 
      maxWidth: '640px', // Más pequeño y compacto
      aspectRatio: '16 / 9', // Escala proporcionalmente en móviles sin desfigurarse
      margin: '32px auto 0', 
      overflow: 'hidden', 
      borderRadius: '16px', 
      boxShadow: '0 8px 30px rgba(0,0,0,0.12)' 
    }}>
      {images.map((img, idx) => (
        <img 
          key={idx} 
          src={img} 
          alt={`Imagen ilustrativa ${idx + 1}`} 
          style={{ 
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%', 
            height: '100%',
            objectFit: 'cover', // Asegura que llene el rectángulo sin deformarse
            opacity: idx === currentIndex ? 1 : 0,
            transition: 'opacity 1.5s ease-in-out' // Transición muy suave (fade)
          }} 
        />
      ))}
    </div>
  );
}
