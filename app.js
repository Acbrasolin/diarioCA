const filters = [...document.querySelectorAll('.filter')];
const feedItems = [...document.querySelectorAll('.feed-item')];
const emptyState = document.querySelector('#empty-state');
const showMore = document.querySelector('#show-more');
let expanded = false;
let toastTimer;

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function applyFilter(kind) {
  let visible = 0;
  feedItems.forEach((item, index) => {
    const match = kind === 'all' || item.dataset.kind === kind;
    const shouldShow = match && (expanded || index < 3 || kind !== 'all');
    item.hidden = !shouldShow;
    if (shouldShow) visible++;
  });
  emptyState.hidden = visible > 0;
  showMore.hidden = kind !== 'all';
  showMore.textContent = expanded ? 'Mostrar menos publicações ↑' : 'Ver todas as publicações ↓';
}

filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(filter => {
    const active = filter === button;
    filter.classList.toggle('active', active);
    filter.setAttribute('aria-selected', String(active));
  });
  applyFilter(button.dataset.filter);
}));

showMore.addEventListener('click', () => {
  expanded = !expanded;
  applyFilter(document.querySelector('.filter.active').dataset.filter);
});

document.querySelectorAll('.join-button').forEach(button => button.addEventListener('click', () => {
  const joined = button.classList.toggle('joined');
  button.textContent = joined ? 'Inscrito ✓' : 'Inscrever-se ＋';
  showToast(joined ? `Inscrição em “${button.dataset.event}” confirmada!` : 'Sua inscrição foi cancelada.');
}));

const modal = document.querySelector('#modal');
const openModal = () => {
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => modal.querySelector('select').focus(), 50);
};
const closeModal = () => {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
};
document.querySelectorAll('#reserve-open, #reserve-open-2').forEach(button => button.addEventListener('click', openModal));
document.querySelector('#modal-close').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

document.querySelector('#reservation-form').addEventListener('submit', event => {
  event.preventDefault();
  closeModal();
  event.currentTarget.reset();
  showToast('Solicitação enviada para a coordenação.');
});

document.querySelector('#reservation-details').addEventListener('click', () => showToast('Reserva confirmada para hoje, das 15:00 às 16:30.'));
document.querySelector('#calendar-open').addEventListener('click', () => showToast('Seu calendário completo estará disponível nesta área.'));
document.querySelector('#menu-toggle').addEventListener('click', () => document.querySelector('#sidebar').classList.toggle('open'));
document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', () => {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  link.classList.add('active');
  document.querySelector('#current-page').textContent = link.dataset.page;
  document.querySelector('#sidebar').classList.remove('open');
}));
document.querySelectorAll('.day').forEach(day => day.addEventListener('click', () => {
  document.querySelectorAll('.day').forEach(item => item.classList.remove('today'));
  day.classList.add('today');
}));
document.querySelectorAll('.round-arrow, .search-toggle, .notification-button, .profile').forEach(button => button.addEventListener('click', () => showToast('Esta área será conectada nas próximas etapas do projeto.')));

applyFilter('all');
