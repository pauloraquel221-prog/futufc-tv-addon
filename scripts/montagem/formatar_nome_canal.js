const SIGLAS_PAIS = [
  "BR", "BRA", "USA", "EUA", "ARG", "UK", "PT", "ES",
  "FR", "DE", "IT", "MX", "CL", "CO", "UY", "PY", "PE", "VE"
];

const REGEX_SIGLA = new RegExp(
  `(?:\\[|\\()?\\b(${SIGLAS_PAIS.join("|")})\\b(?:\\]|\\))?`,
  "gi"
);

function extrairSiglasPais(texto) {
  if (!texto || typeof texto !== "string") return [];
  const encontradas = [];
  for (const m of texto.matchAll(REGEX_SIGLA)) {
    const sigla = (m[1] || "").toUpperCase();
    if (sigla && !encontradas.includes(sigla)) {
      encontradas.push(sigla);
    }
  }
  return encontradas;
}

function formatarNomeCanal(tituloOriginal) {
  if (!tituloOriginal || typeof tituloOriginal !== "string") return "";

  const siglas = extrairSiglasPais(tituloOriginal);

  let limpo = tituloOriginal
    // Remove numeração no início com separadores (ex: "1153 • ", "655 • ", "01 - ", "[12] ")
    .replace(/^\s*[\[(]?\s*\d+\s*[\])]?\s*[-–—:|/•.)]*\s*/u, "")
    // Remove siglas de país onde estiverem para recolocar atrás do nome
    .replace(REGEX_SIGLA, " ")
    // Limpa separadores sobrando e espaços duplicados
    .replace(/\s*[-–—:|/•]\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!limpo) return tituloOriginal.trim();

  if (siglas.length > 0) {
    return `${limpo} [${siglas.join("/")}]`;
  }

  return limpo;
}

module.exports = {
  extrairSiglasPais,
  formatarNomeCanal,
};
