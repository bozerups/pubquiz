# Pubquiz

Een Kahoot-achtige pubquiz in Next.js. De host toont de vragen op het grote scherm, spelers joinen met hun telefoon via een QR-code.

## Starten

```bash
pnpm install
pnpm dev
```

Open daarna [http://localhost:3000](http://localhost:3000). De development-server luistert op alle netwerkinterfaces, zodat telefoons op hetzelfde wifi-netwerk kunnen joinen.

## Spelen

1. Kies **Host een quiz** en open de lobby.
2. Spelers scannen de QR-code of vullen de pincode in.
3. Iedereen vult eerst een eigen naam in en kiest een cartoon-dier als avatar.
4. Als de host start, drukt elke speler op **Ik ben klaar!**. De host kan een speler met × uit de quiz zetten.
5. Daarna volgen de meerkeuzevragen, punten en de tussenstand.

Snellere goede antwoorden leveren meer punten op.

## Quiz laden via JSON

De standaardquiz staat in `public/quizzes/quiz-2026.json`. Op het hostscherm kun je ook een eigen JSON-bestand kiezen.

Structuur:

```json
{
  "id": "jaar-2026",
  "title": "Jaarquiz 2026",
  "subtitle": "Optionele ondertitel",
  "language": "nl",
  "defaultTimeLimit": 20,
  "questions": [
    {
      "id": "nl-01",
      "category": "Nederland",
      "question": "Wat is de hoofdvraag?",
      "timeLimit": 20,
      "explanation": "Korte toelichting op het juiste antwoord.",
      "answers": [
        { "id": "a", "text": "Goed antwoord", "correct": true },
        { "id": "b", "text": "Afleider 1", "correct": false },
        { "id": "c", "text": "Afleider 2", "correct": false },
        { "id": "d", "text": "Afleider 3", "correct": false }
      ]
    }
  ]
}
```

Regels:

- `title` en `questions` zijn verplicht.
- Elke vraag heeft 2 tot 4 antwoorden.
- Precies één antwoord heeft `"correct": true`.
- `timeLimit` is in seconden. Ontbreekt die, dan geldt `defaultTimeLimit`.
- `explanation` is optioneel. Die toelichting verschijnt op de tussenstand.
