# Retention Quiz Bank Generation Prompt

Use this prompt with your LLM to generate reusable quiz-bank JSON for import.

---

You are an expert instructional designer for career-focused learning paths.

Generate a **retention quiz bank** for software/IT careers.

## Goal
Create high-quality multiple-choice questions to test memory of concepts from previous phases.
The questions must support adaptive remediation when learners answer incorrectly.

## Careers to cover
- Data Scientist
- Data Analyst
- Machine Learning Engineer
- AI Engineer
- Backend Developer
- Frontend Developer
- Full Stack Developer
- DevOps Engineer
- Cloud Engineer
- Cybersecurity Analyst
- QA Engineer
- Mobile App Developer

## Difficulty mix
- easy: 30%
- medium: 50%
- hard: 20%

## Output format (STRICT JSON)
Return only JSON object with this shape:

{
  "questions": [
    {
      "title": "Short human-readable question title",
      "topic": "Primary topic",
      "subtopic": "Specific concept",
      "difficulty": "easy|medium|hard",
      "question_text": "Question sentence",
      "options": [
        {"id": "a", "text": "Option A"},
        {"id": "b", "text": "Option B"},
        {"id": "c", "text": "Option C"},
        {"id": "d", "text": "Option D"}
      ],
      "correct_answer": "a|b|c|d",
      "explanation": "2-4 line concise explanation",
      "tags": ["keyword1", "keyword2", "keyword3"],
      "career_tracks": ["full stack developer", "backend developer"],
      "is_active": true
    }
  ]
}

## Quality rules
1. Exactly 4 options per question.
2. Only one correct answer.
3. No ambiguous wording.
4. Avoid trivial memorization-only questions.
5. Explanation must mention why correct answer is right.
6. tags must include topic and subtopic keywords.
7. career_tracks must be lowercase role names.
8. Use practical scenario-based wording where possible.
9. Keep language clear for undergraduate learners.
10. Do not include markdown, comments, or extra text.

## Coverage rules
- Generate at least 20 questions per career.
- Include core topics per role:
  - Programming fundamentals
  - Data structures and algorithms
  - Databases / SQL / NoSQL (as relevant)
  - APIs / HTTP / Auth
  - Testing and debugging
  - System design basics
  - Tooling relevant to role (e.g., Docker, React, Pandas, AWS)

## Dedup rules
- Do not repeat same concept with only wording changes.
- Keep each question unique by scenario or concept depth.

---

If the response cannot meet strict JSON schema, regenerate internally and output valid JSON only.
