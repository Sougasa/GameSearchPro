// API RAWG (você usa a chave pública no frontend; é considerado seguro deixar no JS)
const API_KEY = "1c79bb2f4cdb46eb9fbfb1a11ad20258";

// ::: Estado atual dos filtros :::::::::::::::::::::::::::
let currentFilters = {
  search:   "",     // texto do input de busca
  genre:    "",     // gênero ativo (action, horror, etc.)
  platform: "",     // pc, playstation, xbox
  year:     "",     // 2022, 2023, 2024
  price:    ""      // free ou paid
};

// ::: Inicializar filtros ao carregar a página
window.addEventListener("load", () => {
  // Adiciona evento de clique em todos os botões de gênero e filtro
  document.querySelectorAll(".genre-btn, .filter-btn").forEach(btn => {
    btn.addEventListener("click", e => {
      const target = e.currentTarget;

      if (target.dataset.genre) {
        toggleGenre(target.dataset.genre);
      } else if (target.dataset.filter) {
        toggleFilter(target.dataset.filter);
      }

      // Aplica os filtros após clicar
      applyFilters();
    });
  });

  // Carrega alguns jogos iniciais (sem filtro)
  applyFilters();
});



// ::: Ativa/desativa um gênero :::::::::::::::::::::::::::
function toggleGenre(genre) {
  const btn = document.querySelector(`[data-genre="${genre}"]`);
  btn.classList.toggle("active");

  currentFilters.genre = btn.classList.contains("active") ? genre : "";
}



// ::: Ativa/desativa um filtro de plataforma/ano/preço :::
function toggleFilter(filter) {
  const btn = document.querySelector(`[data-filter="${filter}"]`);
  btn.classList.toggle("active");

  let type;
  if (filter.includes("pc") || filter.includes("playstation") || filter.includes("xbox")) {
    type = "platform";
  } else if (filter.includes("202")) {
    type = "year";
  } else {
    type = "price";
  }

  currentFilters[type] = btn.classList.contains("active") ? btn.dataset.filter : "";
}



// ::: Aplica os filtros e faz a requisição
async function applyFilters() {
  const container = document.getElementById("games");
  container.innerHTML = getLoading();

  // Atualiza o termo de busca
  currentFilters.search = document.getElementById("search").value.trim();

  // Constrói a URL da API
  let url = `https://api.rawg.io/api/games?key=${API_KEY}&page_size=24`;

  if (currentFilters.search) {
    url += `&search=${encodeURIComponent(currentFilters.search.slice(0, 25))}`;
  }

  if (currentFilters.genre) {
    url += `&genres=${currentFilters.genre}`;
  }

  if (currentFilters.platform) {
    url += `&platforms=${getPlatformId(currentFilters.platform)}`;
  }

  if (currentFilters.year) {
    url += `&dates=${currentFilters.year}-01-01,${currentFilters.year}-12-31`;
  }

  if (currentFilters.price === "free") {
    url += `&stores=11`; // 11 = Steam (jogos gratuitos)
  }

  // Ordena por rating e metacritic
  url += `&ordering=-rating,metacritic`;

  try {
    const res  = await fetch(url);
    const data = await res.json();
    const games = data.results || [];

    mostrarJogos(games);

    // Atualiza o contador de resultados
    const count = games.length;
    document.getElementById("results-info").textContent =
      `${count} jogo${count === 1 ? "" : "s"} encontrado${count === 1 ? "" : "s"}`;

  } catch (error) {
    console.error("Erro ao buscar jogos:", error);
    container.innerHTML = `
      <p style="
        text-align: center;
        color: #ff6b6b;
        font-size: 1.2rem;
      ">
        Erro na busca 😔<br>
        <small>Tente novamente ou ajuste o filtro.</small>
      </p>
    `;
  }
}



// ::: Mapeia o nome da plataforma para o ID da API
function getPlatformId(platform) {
  const ids = {
    pc:         1,  // PC
    playstation: 3, // PlayStation
    xbox:       7   // Xbox
  };

  return ids[platform] || "";
}



// ::: Limpa todos os filtros
function clearFilters() {
  currentFilters = {
    search:   "",
    genre:    "",
    platform: "",
    year:     "",
    price:    ""
  };

  document.querySelectorAll(".genre-btn, .filter-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  document.getElementById("search").value = "";

  applyFilters();
}



// ::: Exibe os jogos no container
function mostrarJogos(jogos) {
  const container = document.getElementById("games");

  if (!jogos || jogos.length === 0) {
    container.innerHTML = `
      <div style="
        text-align: center;
        grid-column: 1 / -1;
        padding: 80px 30px;
        color: #a0a0a0;
      ">
        <i class="fas fa-search" style="
          font-size: 5rem;
          margin-bottom: 25px;
          opacity: .4;
        "></i>
        <h3 style="
          font-size: 1.5rem;
          margin-bottom: 15px;
        ">
          Nenhum jogo encontrado
        </h3>
        <p>
          Tente ajustar os filtros ou digitar outro nome de jogo!
        </p>
      </div>
    `;
    return;
  }

  container.innerHTML = jogos.map(g => {
    const thumbnail = g.background_image || "https://via.placeholder.com/300x160/1e293b/fff?text=No+Image";
    const platform  = g.platforms && g.platforms[0]
      ? g.platforms[0].platform.name
      : "Multiplataforma";

    return `
      <div class="card" onclick="abrirDetalhes(${g.id})">
        <img src="${thumbnail}" alt="${g.name}" loading="lazy" />
        <h3>${g.name}</h3>
        <p><i class="fas fa-star"></i> ${g.rating ? g.rating.toFixed(1) : "N/A"}</p>
        <p><i class="fas fa-calendar"></i> ${
          g.released ? new Date(g.released).getFullYear() : "TBA"
        }</p>
        <p><i class="fas fa-laptop"></i> ${platform}</p>
      </div>
    `;
  }).join("");
}



// ::: HTML de loading
function getLoading() {
  return `
    <div class="loading">
      <div class="spinner"></div>
      <p>Filtrando jogos incríveis... 🎮</p>
    </div>
  `;
}



// ::: Abre o modal com detalhes do jogo
async function abrirDetalhes(id) {
  const modal   = document.getElementById("modal");
  const details = document.getElementById("detalhes");

  modal.style.display = "block";
  details.innerHTML   = getLoading();

  try {
    const res  = await fetch(`https://api.rawg.io/api/games/${id}?key=${API_KEY}`);
    const game = await res.json();

    mostrarDetalhes(game);

  } catch (error) {
    console.error("Erro ao carregar detalhes:", error);
    details.innerHTML = `
      <p style="
        text-align: center;
        padding: 50px;
        color: #ff6b6b;
      ">
        Erro ao carregar detalhes. Tente novamente.
      </p>
    `;
  }
}



// ::: Exibe detalhes completos (com tradução)
async function mostrarDetalhes(game) {
  const container = document.getElementById("detalhes");
  const thumbnail = game.background_image || "https://via.placeholder.com/350x220/1e293b/fff?text=No+Image";

  let desc = game.description_raw
    ? game.description_raw.replace(/<[^>]*>/g, "").slice(0, 400) + "..."
    : "Sem descrição disponível.";

  try {
    const q = encodeURIComponent(desc.slice(0, 200));
    const res  = await fetch(`https://api.mymemory.translated.net/get?q=${q}&langpair=en|pt`);
    const data = await res.json();

    if (data.responseData && data.responseData.translatedText) {
      desc = data.responseData.translatedText.slice(0, 400) + "...";
    }

  } catch (error) {
    console.warn("Tradução falhou (usando conteúdo parcial):", error);
    // mantém o texto original curto
  }

  const platforms = game.platforms
    ? game.platforms.map(p => p.platform.name).slice(0, 4).join(", ")
    : "Multiplataforma";

  container.innerHTML = `
    <div class="detalhe-topo">
      <img src="${thumbnail}" alt="${game.name}" />
      <div class="info">
        <h2>${game.name}</h2>
        <p><i class="fas fa-star"></i> ${
          game.rating ? game.rating.toFixed(1) : "N/A"
        }</p>
        <p><i class="fas fa-calendar"></i> ${
          game.released
            ? new Date(game.released).toLocaleDateString("pt-BR")
            : "N/A"
        }</p>
        <p><i class="fas fa-tag"></i> ${
          game.genres
            ? game.genres.map(g => g.name).join(", ")
            : "N/A"
        }</p>
        <p><i class="fas fa-gamepad"></i> ${platforms}</p>
      </div>
    </div>

    <div class="descricao">
      <p>${desc}</p>
    </div>
  `;
}



// ::: Fecha o modal com X
function fecharModal() {
  document.getElementById("modal").style.display = "none";
}



// ::: Fecha o modal ao clicar fora do conteúdo
window.onclick = event => {
  const modal = document.getElementById("modal");

  if (event.target === modal) {
    fecharModal();
  }
};



// ::: Enter na busca → aplica filtros
document.getElementById("search").addEventListener("keypress", e => {
  if (e.key === "Enter") {
    applyFilters();
  }
});