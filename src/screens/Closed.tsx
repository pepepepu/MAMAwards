export function Closed() {
  return (
    <section className="step">
      <div className="plate">
        <h1 className="question" tabIndex={-1} data-step-title>
          Votação encerrada
        </h1>
      </div>
      <div className="footnote plate">
        <p className="notice">Resultados às 19h10</p>
      </div>
    </section>
  );
}
