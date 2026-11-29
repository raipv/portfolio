const themeToggle = document.getElementById('themeToggle');
const themeGlyph = themeToggle.querySelector('.theme-glyph');
const yearElement = document.getElementById('year');

yearElement.textContent = new Date().getFullYear();

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.dataset.theme = isDark ? 'dark' : 'light';
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute(
    'aria-label',
    `Switch to ${isDark ? 'light' : 'dark'} theme`
  );
  themeGlyph.textContent = isDark ? '☼' : '◐';
}

try {
  applyTheme(localStorage.getItem('theme') || 'light');
} catch {
  applyTheme('light');
}

themeToggle.addEventListener('click', () => {
  const nextTheme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);

  try {
    localStorage.setItem('theme', nextTheme);
  } catch {
    return;
  }
});

function appendListItems(list, values) {
  values.forEach((value) => {
    const item = document.createElement('li');
    item.textContent = value;
    list.appendChild(item);
  });
}

function renderSkills(groups) {
  const skillsList = document.getElementById('skillsList');
  skillsList.replaceChildren();

  groups.forEach((group) => {
    const section = document.createElement('section');
    section.className = 'skill-group';

    const heading = document.createElement('h3');
    heading.textContent = group.name;

    const list = document.createElement('ul');
    appendListItems(list, group.items);
    section.append(heading, list);
    skillsList.appendChild(section);
  });
}

function renderProjects(projects) {
  const projectsList = document.getElementById('projectsList');
  projectsList.replaceChildren();

  projects.forEach((project) => {
    const article = document.createElement('article');
    article.className = 'experience-item reveal';

    const metadata = document.createElement('div');
    metadata.className = 'experience-meta';
    const currentLabel = document.createElement('span');
    currentLabel.textContent = 'CURRENT ROLE';
    const categoryLabel = document.createElement('span');
    categoryLabel.textContent = 'QA ENGINEERING';
    metadata.append(currentLabel, categoryLabel);

    const main = document.createElement('div');
    main.className = 'experience-main';

    const role = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = project.title;
    const roleName = document.createElement('p');
    roleName.textContent = project.role;
    role.append(title, roleName);

    const detail = document.createElement('div');
    detail.className = 'experience-detail';
    const description = document.createElement('p');
    description.textContent = project.description;
    const responsibilities = document.createElement('ul');
    appendListItems(responsibilities, project.responsibilities);
    detail.append(description, responsibilities);

    const arrow = document.createElement('span');
    arrow.className = 'experience-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';

    main.append(role, detail, arrow);
    article.append(metadata, main);
    projectsList.appendChild(article);
  });
}

function revealContent() {
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !('IntersectionObserver' in window)
  ) {
    return;
  }

  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll('.reveal').forEach((element) => {
    observer.observe(element);
  });
}

async function loadPortfolioData() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) {
      throw new Error(`Portfolio data request failed: ${response.status}`);
    }

    const data = await response.json();
    document.title = `${data.name} | ${data.headline}`;
    document.getElementById('name').textContent = data.name;
    document.getElementById('title').textContent = data.headline;
    document.getElementById('location').textContent = data.location;
    document.getElementById('contactLocation').textContent =
      `Based in ${data.location}`;
    document.getElementById('secondaryTitle').textContent =
      `Also a ${data.secondaryTitle.toLowerCase()}`;
    document.getElementById('aboutPreview').textContent = data.heroSummary;
    document.getElementById('aboutText').textContent = data.about.text;
    document.getElementById('footerName').textContent = data.name;
    document.getElementById('profileImage').src = data.profileImage;

    const emailLink = document.getElementById('emailLink');
    emailLink.textContent = data.contact.email;
    emailLink.href = `mailto:${data.contact.email}`;

    const githubLink = document.getElementById('githubLink');
    githubLink.href = data.contact.github;

    const linkedinLink = document.getElementById('linkedinLink');
    linkedinLink.href = data.contact.linkedin;

    renderSkills(data.skills);
    renderProjects(data.projects);
  } catch {
    document.body.dataset.dataError = 'true';
  } finally {
    revealContent();
  }
}

loadPortfolioData();
