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

  projects: [
    {
      kicker: '01 // BRANDING & EDITORIAL',
      title: 'Sistemas Editoriais & Identidade',
      description: 'Sistemas visuais, diagramação editorial, manuais de marca e peças gráficas de alto impacto.',
      linkLabel: 'Explorar Case →',
      url: 'https://behance.net/eduardopadovani'
    },
    {
      kicker: '02 // UX/UI & LANDING PAGES',
      title: 'Interfaces, UX/UI & Experiências 3D',
      description: 'Produtos digitais e landing pages orientadas à conversão combinando arquitetura de informação, Figma e WebGL.',
      linkLabel: 'Ver Projeto →',
      url: 'https://epdesigner.com'
    },
    {
      kicker: '03 // IA & FLUXOS CRIATIVOS',
      title: 'Fluxos Generativos & Automação',
      description: 'Produção visual assistida por IA, prototipagem rápida e pipelines criativos sob medida.',
      linkLabel: 'Ver Detalhes →',
      url: 'https://behance.net/eduardopadovani'
    }
  ]
};
