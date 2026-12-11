// The recap shown before a topic's questions, on the projector and on phones.
export default function Intro({ intro }) {
  return (
    <div className="lesson">
      <p className="eyebrow">Before the questions</p>
      <h1>{intro.topic}</h1>
      <p className="line">{intro.line}</p>
      <div>
        <pre>
          <code>{intro.code}</code>
        </pre>
        <ul>
          {intro.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
