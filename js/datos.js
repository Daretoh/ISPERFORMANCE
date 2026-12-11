// Servicios de detailing con sus precios por tamaño (los mismos de detailing.html).
window.ISP = {
  tallas: [
    { id: 'S',  nombre: 'City car',          ej: 'Spark, Yaris, Swift',        ico: 's' },
    { id: 'M',  nombre: 'Sedán o hatchback', ej: 'Corolla, Mazda 3, Elantra',  ico: 'm' },
    { id: 'L',  nombre: 'SUV o camioneta',   ej: 'Hilux, Ranger, CX-5',        ico: 'l' },
    { id: 'XL', nombre: 'Full size o van',   ej: 'RAM, Tahoe, H1, Sprinter',   ico: 'xl' }
  ],
  categorias: [
    { id: 'limpieza', nombre: 'Limpieza' },
    { id: 'pulido', nombre: 'Pulido' },
    { id: 'ceramico', nombre: 'Cerámico' },
    { id: 'interior', nombre: 'Interior' },
    { id: 'especial', nombre: 'Especiales' }
  ],
  servicios: [
    { id: 'core', cat: 'limpieza', nombre: 'Core · Limpieza básica', txt: 'Espuma activa, plásticos y ruedas, aspirado, cera de mantención.', t: 'Lavado', p: { S: 35000, M: 40000, L: 45000, XL: 55000 } },
    { id: 'advance', cat: 'limpieza', nombre: 'Advance · Limpieza intermedia', txt: 'Exterior e interior detallado con sellado sintético (2 a 3 meses).', p: { S: 50000, M: 55000, L: 60000, XL: 65000 } },
    { id: 'pro', cat: 'limpieza', nombre: 'Pro · Limpieza avanzada', txt: 'Descontaminación de pintura y protección cerámica de 3 a 6 meses.', p: { S: 80000, M: 90000, L: 95000, XL: 100000 } },
    { id: 'motor', cat: 'limpieza', nombre: 'Limpieza de motor', txt: 'Polvo y grasa fuera, componentes eléctricos protegidos, plásticos acondicionados.', p: { S: 25000, M: 30000, L: 40000, XL: 45000 } },
    { id: 'pul-std', cat: 'pulido', nombre: 'Pulido estándar', txt: 'Rayas superficiales fuera y brillo notable. 9 a 11 horas.', p: { S: 120000, M: 140000, L: 150000, XL: 170000 } },
    { id: 'pul-pre', cat: 'pulido', nombre: 'Pulido premium', txt: 'Rayas medias y profundas, brillo restaurado e impermeabilizante de vidrios. 15 a 16 horas.', p: { S: 170000, M: 190000, L: 210000, XL: 230000 } },
    { id: 'cer-1', cat: 'ceramico', nombre: 'Cerámico 1 año', txt: 'Pulido de preparación y cerámico en pintura y vidrios. 2 a 3 días.', p: { S: 200000, M: 250000, L: 300000, XL: 350000 } },
    { id: 'cer-2', cat: 'ceramico', nombre: 'Cerámico 2 años', txt: 'Pulido estándar, motor y tapiz, cerámico de 2 años. 2 a 3 días.', p: { S: 250000, M: 300000, L: 350000, XL: 400000 } },
    { id: 'cer-3', cat: 'ceramico', nombre: 'Cerámico 3 años', txt: 'Pulido técnico avanzado y protección máxima. 3 a 4 días.', p: { S: 300000, M: 350000, L: 400000, XL: 450000 } },
    { id: 'cer-m', cat: 'ceramico', nombre: 'Mantención cerámica', txt: 'Lavado pH neutro y reactivación hidrofóbica. 1,5 a 2,5 horas.', p: { S: 45000, M: 50000, L: 55000, XL: 65000 } },
    { id: 'int', cat: 'interior', nombre: 'Detallado integral interior', txt: 'Tapiz, asientos, alfombras, cielo, plásticos y olores. 1 a 2 días.', p: { S: 130000, M: 150000, L: 170000, XL: 200000 } },
    { id: 'full', cat: 'interior', nombre: 'Detallado integral full', txt: 'Interior y exterior completos, motor y cerámico de 3 a 6 meses.', p: { S: 260000, M: 300000, L: 340000, XL: 400000 } },
    { id: 'asientos', cat: 'interior', nombre: 'Limpieza profunda de asientos', txt: 'Extracción con bactericida, manchas y olores; cuero acondicionado.', p: null },
    { id: 'techo', cat: 'interior', nombre: 'Limpieza de techo', txt: 'Productos seguros para telas delicadas.', fijo: 40000 },
    { id: 'techo-p', cat: 'interior', nombre: 'Sellado hidrorrepelente de techo', txt: 'Protección textil, opcional a la limpieza.', fijo: 30000 },
    { id: 'parabrisas', cat: 'especial', nombre: 'Cerámico de parabrisas', txt: 'Limpieza profunda y sellado: mejor visibilidad con lluvia.', fijo: 20000 },
    { id: 'laterales', cat: 'especial', nombre: 'Cerámico de vidrios laterales', txt: '$5.000 por vidrio. Indícanos cuántos.', p: null },
    { id: 'venta', cat: 'especial', nombre: 'Preparación para la venta', txt: 'Lavado detallado, pulido de realce, motor y encerado a máquina.', p: { S: 90000, M: 110000, L: 130000, XL: 150000 } }
  ]
};

// Siluetas de lado por talla (S, M, L, XL)
const SIL = {
  s: { d: 'M12 38V29Q12 24 17 23L27 21 36 13Q40 10 45 10H70Q75 10 78 13L88 22Q98 23 100 28V38H91A7 7 0 0 0 77 38H33A7 7 0 0 0 19 38Z', l: 'M38 13 33 21H84L76 13', r: [[26, 38, 6], [84, 38, 6]] },
  m: { d: 'M6 38V31Q6 27 11 26L30 22 42 13Q46 10 52 10H72Q78 10 82 14L92 22 108 24Q114 25 114 30V38H103A7 7 0 0 0 89 38H31A7 7 0 0 0 17 38Z', l: 'M44 13 35 22H88L80 13', r: [[24, 38, 6], [96, 38, 6]] },
  l: { d: 'M4 38V27Q4 23 9 22L26 20 36 9Q38 7 42 7H64Q67 7 68 10V20H114Q116 20 116 23V38H105A8 8 0 0 0 89 38H33A8 8 0 0 0 17 38Z', l: 'M38 10 31 19H64V10M68 20V30', r: [[25, 38, 7], [97, 38, 7]] },
  xl: { d: 'M4 38V24Q4 20 8 18L18 10Q21 7 26 7H108Q114 7 115 13L116 32V38H106A8 8 0 0 0 90 38H32A8 8 0 0 0 16 38Z', l: 'M20 11 12 19H36V11M42 11V19H110V11', r: [[24, 38, 7], [98, 38, 7]] },
};
window.ISP.silueta = (k) => `<svg viewBox="0 0 120 48" aria-hidden="true"><path d="${SIL[k].d}"/><path d="${SIL[k].l}"/>${SIL[k].r.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>`;
