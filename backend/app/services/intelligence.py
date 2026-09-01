def heuristic_resume_extract(text: str) -> dict:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    skills_keywords = [
        "python",
        "javascript",
        "typescript",
        "react",
        "fastapi",
        "sql",
        "aws",
        "docker",
        "kubernetes",
        "llm",
        "rag",
        "machine learning",
        "pytorch",
        "tensorflow",
        "livekit",
        "next.js",
        "postgres",
    ]
    lower = text.lower()
    skills = [kw for kw in skills_keywords if kw in lower]
    name = lines[0][:80] if lines else None
    return {
        "name": name,
        "skills": skills,
        "education": [],
        "experience": [],
        "projects": [],
        "technologies": skills,
        "certifications": [],
        "preview": text[:1200],
    }


def heuristic_job_extract(text: str) -> dict:
    skills_keywords = [
        "python",
        "javascript",
        "typescript",
        "react",
        "fastapi",
        "sql",
        "aws",
        "docker",
        "kubernetes",
        "llm",
        "rag",
        "machine learning",
        "communication",
        "system design",
    ]
    lower = text.lower()
    skills = [kw for kw in skills_keywords if kw in lower]
    return {
        "required_skills": skills,
        "preferred_skills": [],
        "responsibilities": [],
        "experience_requirements": "",
        "important_technologies": skills,
        "preview": text[:1200],
    }


def build_interview_plan(role: str, interview_type: str, difficulty: str, duration: int) -> dict:
    role_topics = {
        "ai engineer": ["Python", "Machine Learning", "LLMs", "RAG", "Vector Databases", "System Design"],
        "software engineer": ["Data Structures", "System Design", "APIs", "Testing", "Problem Solving"],
        "data scientist": ["Statistics", "Machine Learning", "Python", "Experimentation", "Communication"],
        "backend developer": ["APIs", "Databases", "Concurrency", "System Design", "Reliability"],
        "frontend developer": ["React", "TypeScript", "Accessibility", "Performance", "UX"],
        "sales representative": ["Discovery", "Objection Handling", "Product Knowledge", "Communication"],
    }
    topics = role_topics.get(role.lower(), ["Role Fit", "Core Skills", "Problem Solving", "Communication"])
    if interview_type == "behavioral":
        topics = ["Leadership", "Conflict", "Ownership", "Communication"]
    if interview_type == "system_design":
        topics = ["Requirements", "Architecture", "Trade-offs", "Scaling"]
    return {
        "interview_plan": {
            "topics": topics,
            "skills_to_evaluate": topics + ["Communication", "Problem Solving"],
            "difficulty": difficulty,
            "estimated_duration": duration,
        }
    }
