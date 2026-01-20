import './style.css'

document.addEventListener('DOMContentLoaded', () => {
  // Navigation scroll effect
  const header = document.querySelector('header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.style.padding = '1rem 5%';
      header.style.background = 'rgba(255, 255, 255, 0.9)';
    } else {
      header.style.padding = '1.5rem 5%';
      header.style.background = 'rgba(255, 255, 255, 0.7)';
    }
  });

  // Smooth scroll for anchors
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      const targetElement = document.querySelector(targetId);

      if (targetElement) {
        if (targetId.startsWith('#token-') && targetId !== '#token') { // Exclude general #token intro
          if (!isAuthenticated) {
            checkPasswordAndReveal(targetId, targetElement);
            return; // Stop scroll until authenticated
          } else {
            // Already authenticated: just ensure it's visible
            targetElement.style.display = 'block';
          }
        }

        window.scrollTo({
          top: targetElement.offsetTop - 80,
          behavior: 'smooth'
        });
      }
    });
  });

  // Authentication State
  let isAuthenticated = false;

  async function checkPasswordAndReveal(targetId, targetElement) {
    const password = prompt("Enter Admin Password:");
    if (!password) return;

    try {
      const result = await callBackend('/api/verify-pwd', { password });
      if (result.success) {
        isAuthenticated = true;
        alert("Authentication Successful!");
        targetElement.style.display = 'block';
        window.scrollTo({
          top: targetElement.offsetTop - 80,
          behavior: 'smooth'
        });
      } else {
        alert("Incorrect Password!");
      }
    } catch (error) {
      alert("Verification Failed: " + error.message);
    }
  }

  // Scroll reveal animation
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

  // Token Management Logic
  const btnIssueToken = document.getElementById('btn-issue-token');
  const issueResult = document.getElementById('issue-result');

  const distAddressInput = document.getElementById('dist-address');
  const btnDistToken = document.getElementById('btn-dist-token');
  const distResult = document.getElementById('dist-result');

  const transferAddressInput = document.getElementById('transfer-address');
  const transferAmountInput = document.getElementById('transfer-amount');
  const btnTransferToken = document.getElementById('btn-transfer-token');
  const transferResult = document.getElementById('transfer-result');

  // Helper to call backend
  async function callBackend(endpoint, body) {
    try {
      const response = await fetch(`http://localhost:3000${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Request failed');
      return data;
    } catch (error) {
      throw error;
    }
  }

  if (btnIssueToken) {
    btnIssueToken.addEventListener('click', async () => {
      // No amount input needed, system default used
      btnIssueToken.disabled = true;
      issueResult.textContent = 'Processing...';
      issueResult.style.color = 'var(--primary)';

      try {
        const result = await callBackend('/api/issue-token', {});
        issueResult.textContent = `Success! Hash: ${result.hash}`;
      } catch (error) {
        issueResult.textContent = `Error: ${error.message}`;
        issueResult.style.color = 'red';
      } finally {
        btnIssueToken.disabled = false;
      }
    });
  }

  if (btnDistToken) {
    btnDistToken.addEventListener('click', async () => {
      const destination = distAddressInput.value;
      // No amount input needed, system default used
      if (!destination) return alert('Please enter address');

      btnDistToken.disabled = true;
      distResult.textContent = 'Processing...';
      distResult.style.color = 'var(--primary)';

      try {
        const result = await callBackend('/api/distribute-token', { destination });
        distResult.textContent = `Success! Hash: ${result.hash}`;
      } catch (error) {
        distResult.textContent = `Error: ${error.message}`;
        distResult.style.color = 'red';
      } finally {
        btnDistToken.disabled = false;
      }
    });
  }

  if (btnTransferToken) {
    btnTransferToken.addEventListener('click', async () => {
      const destination = transferAddressInput.value;
      const amount = transferAmountInput.value;
      if (!destination || !amount) return alert('Please enter address and amount');

      btnTransferToken.disabled = true;
      transferResult.textContent = 'Processing...';
      transferResult.style.color = 'var(--primary)';

      try {
        const result = await callBackend('/api/transfer-token', { destination, amount });
        transferResult.textContent = `Success! Hash: ${result.hash}`;
      } catch (error) {
        transferResult.textContent = `Error: ${error.message}`;
        transferResult.style.color = 'red';
      } finally {
        btnTransferToken.disabled = false;
      }
    });
  }




  // Language Switcher Logic
  const langEnBtn = document.getElementById('lang-en');
  const langKoBtn = document.getElementById('lang-ko');
  const i18nElements = document.querySelectorAll('.i18n');


  function updateLanguage(lang) {
    document.documentElement.lang = lang;
    i18nElements.forEach(el => {
      const text = el.getAttribute(`data-${lang}`);
      if (text) {
        if (el.tagName === 'TITLE') {
          document.title = text;
        } else {
          el.innerHTML = text;
        }
      }
      if (el.classList.contains('i18n-placeholder')) {
        const placeholder = el.getAttribute(`data-${lang}-placeholder`);
        if (placeholder) el.placeholder = placeholder;
      }
    });

    // Update all inputs lang attribute and validation messages
    document.querySelectorAll('input').forEach(input => {
      input.lang = lang;
    });



    // Update button states
    if (lang === 'en') {
      langEnBtn.classList.add('active');
      langKoBtn.classList.remove('active');
    } else {
      langKoBtn.classList.add('active');
      langEnBtn.classList.remove('active');
    }

    localStorage.setItem('gaia-lang', lang);
  }


  langEnBtn.addEventListener('click', () => updateLanguage('en'));
  langKoBtn.addEventListener('click', () => updateLanguage('ko'));

  // Tetris Game Logic
  const canvas = document.getElementById('tetris-canvas');
  const context = canvas.getContext('2d');
  const scoreElement = document.getElementById('tetris-score');
  const levelElement = document.getElementById('tetris-level');
  const startBtn = document.getElementById('start-game-btn');
  const gameOverlay = document.getElementById('game-overlay');

  context.scale(20, 20);

  function arenaSweep() {
    let rowCount = 1;
    outer: for (let y = arena.length - 1; y > 0; --y) {
      for (let x = 0; x < arena[y].length; ++x) {
        if (arena[y][x] === 0) {
          continue outer;
        }
      }
      const row = arena.splice(y, 1)[0].fill(0);
      arena.unshift(row);
      ++y;
      player.score += rowCount * 10;
      rowCount *= 2;
    }
  }

  function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
      for (let x = 0; x < m[y].length; ++x) {
        if (m[y][x] !== 0 &&
          (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
          return true;
        }
      }
    }
    return false;
  }

  function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
      matrix.push(new Array(w).fill(0));
    }
    return matrix;
  }

  function createPiece(type) {
    if (type === 'I') {
      return [
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
      ];
    } else if (type === 'L') {
      return [
        [0, 2, 0],
        [0, 2, 0],
        [0, 2, 2],
      ];
    } else if (type === 'J') {
      return [
        [0, 3, 0],
        [0, 3, 0],
        [3, 3, 0],
      ];
    } else if (type === 'O') {
      return [
        [4, 4],
        [4, 4],
      ];
    } else if (type === 'Z') {
      return [
        [5, 5, 0],
        [0, 5, 5],
        [0, 0, 0],
      ];
    } else if (type === 'S') {
      return [
        [0, 6, 6],
        [6, 6, 0],
        [0, 0, 0],
      ];
    } else if (type === 'T') {
      return [
        [0, 7, 0],
        [7, 7, 7],
        [0, 0, 0],
      ];
    }
  }

  function drawMatrix(matrix, offset) {
    matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          context.fillStyle = colors[value];
          context.fillRect(x + offset.x, y + offset.y, 1, 1);
          // Highlight
          context.strokeStyle = 'rgba(255,255,255,0.1)';
          context.lineWidth = 0.05;
          context.strokeRect(x + offset.x, y + offset.y, 1, 1);
        }
      });
    });
  }

  function draw() {
    context.fillStyle = '#1a2a3a';
    context.fillRect(0, 0, canvas.width, canvas.height);

    drawMatrix(arena, { x: 0, y: 0 });
    drawMatrix(player.matrix, player.pos);
  }

  function merge(arena, player) {
    player.matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          arena[y + player.pos.y][x + player.pos.x] = value;
        }
      });
    });
  }

  function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
      for (let x = 0; x < y; ++x) {
        [
          matrix[x][y],
          matrix[y][x],
        ] = [
            matrix[y][x],
            matrix[x][y],
          ];
      }
    }
    if (dir > 0) {
      matrix.forEach(row => row.reverse());
    } else {
      matrix.reverse();
    }
  }

  function playerDrop() {
    player.pos.y++;
    if (collide(arena, player)) {
      player.pos.y--;
      merge(arena, player);
      playerReset();
      arenaSweep();
      updateScore();
    }
    dropCounter = 0;
  }

  function playerMove(offset) {
    player.pos.x += offset;
    if (collide(arena, player)) {
      player.pos.x -= offset;
    }
  }

  function playerReset() {
    const pieces = 'TJLOSZI';
    player.matrix = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) -
      (player.matrix[0].length / 2 | 0);
    if (collide(arena, player)) {
      arena.forEach(row => row.fill(0));
      player.score = 0;
      updateScore();
      gameOver();
    }
  }

  function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(arena, player)) {
      player.pos.x += offset;
      offset = -(offset + (offset > 0 ? 1 : -1));
      if (offset > player.matrix[0].length) {
        rotate(player.matrix, -dir);
        player.pos.x = pos;
        return;
      }
    }
  }

  let dropCounter = 0;
  let defaultDropInterval = 1000;
  let dropInterval = defaultDropInterval;
  let lastTime = 0;
  let isSoftDropping = false;

  function update(time = 0) {
    if (!gameRunning) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;

    // Apply soft drop acceleration
    const currentDropInterval = isSoftDropping ? Math.min(50, dropInterval / 10) : dropInterval;

    if (dropCounter > currentDropInterval) {
      playerDrop();
    }

    draw();
    requestAnimationFrame(update);
  }

  function updateScore() {
    scoreElement.innerText = player.score;
    const level = (player.score / 100 | 0) + 1;
    levelElement.innerText = level;
    defaultDropInterval = Math.max(100, 1000 - (level - 1) * 100);
    dropInterval = defaultDropInterval;
  }

  function gameOver() {
    gameRunning = false;
    gameOverlay.style.display = 'flex';
    const startBtnTextKo = '다시 시작';
    const startBtnTextEn = 'Restart Game';
    const currentLang = document.documentElement.lang || 'en';
    startBtn.innerText = currentLang === 'ko' ? startBtnTextKo : startBtnTextEn;
    startBtn.setAttribute('data-ko', startBtnTextKo);
    startBtn.setAttribute('data-en', startBtnTextEn);
  }

  const colors = [
    null,
    '#ff0d72',
    '#0dc2ff',
    '#0dff72',
    '#f538ff',
    '#ff8e0d',
    '#ffe138',
    '#3877ff',
  ];

  const arena = createMatrix(12, 20);

  const player = {
    pos: { x: 0, y: 0 },
    matrix: null,
    score: 0,
  };

  let gameRunning = false;

  startBtn.addEventListener('click', () => {
    gameOverlay.style.display = 'none';
    gameRunning = true;
    playerReset();
    updateScore();
    update();
  });

  document.addEventListener('keydown', event => {
    if (!gameRunning) return;

    const keyMap = {
      'ArrowLeft': () => playerMove(-1),
      'ArrowRight': () => playerMove(1),
      'ArrowDown': () => { isSoftDropping = true; },
      'ArrowUp': () => playerRotate(1),
    };

    if (keyMap[event.key]) {
      event.preventDefault();
      keyMap[event.key]();
    }
  });

  document.addEventListener('keyup', event => {
    if (event.key === 'ArrowDown') {
      isSoftDropping = false;
    }
  });

  // Initialize language
  const savedLang = localStorage.getItem('gaia-lang') || 'en';
  updateLanguage(savedLang);
});
