const QUESTIONS = [
  [
    "What is KodoNorth?",
    "KodoNorth helps individual investors in India compare debt mutual funds, approve orders and track their investments. Kodo Technologies Private Limited operates KodoNorth as an AMFI-registered Mutual Fund Distributor (ARN-354182).",
  ],
  [
    "What can I invest in?",
    "You can explore debt mutual funds, including liquid and short-duration funds, from 20 asset management companies. You choose the fund and amount and approve each order.",
  ],
  [
    "When will I receive my money after redeeming a liquid fund?",
    "Proceeds typically reach your registered bank account on the next business day. Timing depends on the scheme, applicable cut-off and holidays.",
  ],
  [
    "Can I import my existing holdings?",
    "Importing your holdings is coming soon. Today, you can track investments you make through KodoNorth.",
  ],
] as const;

export function Questions() {
  return (
    <section id="faq" className="block ind-faq">
      <div className="wrap">
        <h2>Frequently asked questions</h2>
        <div className="questions">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
