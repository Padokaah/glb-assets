export const PORTFOLIO_CONFIG = {
  glbUrl: './ead778a3-b80b-47f1-a421-921913d14b5b.glb',
  modelBaseYaw: -Math.PI / 2,
  badgeLabel: 'PORTFÓLIO 2026',
  title: 'EDUARDO PADOVANI',
  subtitle: 'DESIGNER GRÁFICO & UX/UI DESIGNER',

  sections: {
    sobre: {
      kicker: '01 // TRAJETÓRIA & IDEIAS',
      title: 'Sobre Mim',
      html: `
        <p>Designer Gráfico e UX/UI Designer focado em sistemas visuais de alto contraste, interfaces digitais, editorial e experiências interativas.</p>
        <p>Combino rigor tipográfico, usabilidade e estrutura visual com automação e prototipagem rápida para tirar ideias do conceito à produção.</p>
        <div class="drawer-tags">
          <span class="drawer-tag">UX/UI Design</span>
          <span class="drawer-tag">Design Systems</span>
          <span class="drawer-tag">Design Editorial</span>
          <span class="drawer-tag">Web &amp; 3D</span>
        </div>
      `
    },
    processo: {
      kicker: '02 // FLUXOS & FERRAMENTAS',
      title: 'Processo & IA',
      html: `
        <p>Fluxo híbrido integrando design clássico e UX/UI com inteligência artificial generativa e código para acelerar exploração visual sem perder acabamento artesanal.</p>
        <div class="drawer-tags">
          <span class="drawer-tag">Figma</span>
          <span class="drawer-tag">Adobe CC</span>
          <span class="drawer-tag">Three.js / WebGL</span>
          <span class="drawer-tag">IA Generativa</span>
          <span class="drawer-tag">Automação N8N</span>
        </div>
      `
    },
    contato: {
      kicker: '04 // VAMOS CONVERSAR',
      title: 'Contato',
      html: `
        <p>Aberto a projetos de UX/UI design, identidade visual, landing pages e experiências web interativas.</p>
        <a class="drawer-cta" href="https://epdesigner.com" target="_blank" rel="noopener">Acessar epdesigner.com →</a>
      `
    }
  },

  mindProjects: [
    {
      id: 'mega-vino',
      kicker: 'PERFORMANCE & CONTEÚDO VISUAL',
      title: 'MEGA VINO',
      subtitle: 'WINE STORE',
      bg: '#130d0f',
      accent: '#c8a97e',
      text: '#f5efe6'
    },
    {
      id: 'aeon',
      kicker: 'ESTRATÉGIA B2B & CONVERSÃO',
      title: 'aeon',
      subtitle: 'PRIVATE LABEL',
      bg: '#1c1917',
      accent: '#ff6a00',
      text: '#ff6a00'
    },
    {
      id: 'sanffer',
      kicker: 'SOCIAL MEDIA & META ADS',
      title: 'SANFFER',
      subtitle: 'MODA & POSICIONAMENTO',
      bg: '#f4efe8',
      accent: '#e11d2e',
      text: '#141414'
    },
    {
      id: 'cards-of-paradise',
      kicker: 'SOCIAL MEDIA & PERFORMANCE',
      title: 'CARDS OF PARADISE',
      subtitle: 'MULTIVERSO DOS TCGS',
      bg: '#1c1836',
      accent: '#9d7bff',
      text: '#f3f0ff'
    }
  ]
};
