"""
Demo data seed script.
Run once after db.create_all():   python seed_demo.py
"""
import json
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app import create_app, db
from app.models import (
    User, Resume, ExtractedSkill, Job, JobSkill, Analysis, SkillMatch, SkillGap, Screening,
)
from app.schema import upgrade_screening_schema
from app.matching.engine import MatchingEngine
from app.explainability.explainer import generate_explanation
from app.explainability.skill_gap import generate_skill_gaps


DEMO_RESUMES = [
    {
        "candidate_name": "Aisha Patel",
        "email": "aisha.patel@example.com",
        "phone": "+91 9876543210",
        "filename": "aisha_patel_resume.pdf",
        "file_type": "pdf",
        "total_experience_months": 30,
        "education": [{"degree": "Bachelor's", "college": "IIT Bombay", "year": "2022", "gpa": "8.7"}],
        "experience": [
            {"title": "ML Engineer Intern", "company": "DataTech Labs", "start_date": "Jun 2021", "end_date": "Dec 2021", "duration_months": 6, "description": "Built NLP models for text classification."},
            {"title": "Junior Data Scientist", "company": "Analytics Corp", "start_date": "Jan 2022", "end_date": "Jul 2024", "duration_months": 30, "description": "ML pipelines, NLP using Python, TensorFlow and SQL."},
        ],
        "projects": [
            {"name": "Fake News Detection", "description": "NLP-based fake news classifier using BERT, 94% accuracy"},
            {"name": "Customer Churn Prediction", "description": "ML model using Python, scikit-learn, pandas, SQL"},
        ],
        "certifications": [{"name": "TensorFlow Developer Certificate", "year": "2023"}],
        "raw_text": "Aisha Patel | aisha.patel@example.com | +91 9876543210\n\nSkills: Python, Machine Learning, NLP, Deep Learning, TensorFlow, scikit-learn, Pandas, SQL, NumPy\n\nWork Experience:\nJunior Data Scientist at Analytics Corp (Jan 2022 - Jul 2024)\nML Engineer Intern at DataTech Labs (Jun 2021 - Dec 2021)\n\nEducation: B.Tech CS, IIT Bombay, 2022, CGPA 8.7",
        "skills": ["python", "machine learning", "natural language processing", "deep learning",
                   "tensorflow", "scikit-learn", "pandas", "sql", "numpy", "keras"],
    },
    {
        "candidate_name": "Rahul Sharma",
        "email": "rahul.sharma@example.com",
        "phone": "+91 8765432109",
        "filename": "rahul_sharma_resume.pdf",
        "file_type": "pdf",
        "total_experience_months": 48,
        "education": [{"degree": "Bachelor's", "college": "BITS Pilani", "year": "2020", "gpa": "7.9"}],
        "experience": [
            {"title": "Backend Developer", "company": "TechSolutions Pvt Ltd", "start_date": "Aug 2020", "end_date": "Jul 2024", "duration_months": 48, "description": "Java Spring Boot microservices, Docker, Kubernetes, PostgreSQL."},
        ],
        "projects": [
            {"name": "E-Commerce Platform", "description": "Spring Boot microservices with Docker and Kubernetes"},
            {"name": "Real-time Chat App", "description": "Java, Redis, PostgreSQL"},
        ],
        "certifications": [{"name": "AWS Certified Developer Associate", "year": "2023"}],
        "raw_text": "Rahul Sharma | rahul.sharma@example.com\n\nSkills: Java, Spring Boot, Docker, Kubernetes, PostgreSQL, Redis, AWS, REST API, Microservices, Git\n\nWork Experience:\nBackend Developer at TechSolutions (Aug 2020 - Jul 2024)\n\nEducation: B.E. CS, BITS Pilani, 2020, CGPA 7.9",
        "skills": ["java", "spring boot", "docker", "kubernetes", "postgresql", "redis",
                   "aws", "rest api", "microservices", "git", "ci/cd"],
    },
    {
        "candidate_name": "Priya Nair",
        "email": "priya.nair@example.com",
        "phone": "+91 7654321098",
        "filename": "priya_nair_resume.pdf",
        "file_type": "pdf",
        "total_experience_months": 18,
        "education": [{"degree": "Master's", "college": "NIT Trichy", "year": "2023", "gpa": "9.1"}],
        "experience": [
            {"title": "Computer Vision Intern", "company": "VisionAI Labs", "start_date": "Jan 2022", "end_date": "Jun 2022", "duration_months": 6, "description": "Object detection using PyTorch and OpenCV."},
            {"title": "AI Research Associate", "company": "Research Institute", "start_date": "Jul 2023", "end_date": "Dec 2024", "duration_months": 18, "description": "Deep learning, PyTorch, TensorFlow, NLP using Hugging Face."},
        ],
        "projects": [
            {"name": "Medical Image Segmentation", "description": "U-Net with PyTorch, 91% dice score"},
            {"name": "Sentiment Analysis API", "description": "Hugging Face transformers, Flask REST API"},
        ],
        "certifications": [{"name": "Deep Learning Specialization (Coursera)", "year": "2022"}],
        "raw_text": "Priya Nair | priya.nair@example.com\n\nSkills: Python, Deep Learning, Computer Vision, PyTorch, TensorFlow, NLP, Hugging Face, NumPy, OpenCV, Flask\n\nEducation: M.Tech AI, NIT Trichy, 2023, CGPA 9.1",
        "skills": ["python", "deep learning", "computer vision", "pytorch", "tensorflow",
                   "natural language processing", "hugging face", "numpy", "flask", "keras"],
    },
    {
        "candidate_name": "Arjun Mehta",
        "email": "arjun.mehta@example.com",
        "phone": "+91 6543210987",
        "filename": "arjun_mehta_resume.pdf",
        "file_type": "pdf",
        "total_experience_months": 12,
        "education": [{"degree": "Bachelor's", "college": "VIT University", "year": "2023", "gpa": "8.2"}],
        "experience": [
            {"title": "Frontend Developer Intern", "company": "StartupXYZ", "start_date": "Jan 2023", "end_date": "Jun 2023", "duration_months": 6, "description": "React.js, TypeScript, Tailwind CSS."},
            {"title": "Junior Full Stack Developer", "company": "WebAgency Co", "start_date": "Jul 2023", "end_date": "Jul 2024", "duration_months": 12, "description": "React, Node.js, MongoDB, Express.js, REST API."},
        ],
        "projects": [
            {"name": "Task Management App", "description": "React, Node.js, MongoDB full-stack"},
            {"name": "Portfolio Website", "description": "Next.js, TypeScript, Tailwind CSS"},
        ],
        "certifications": [],
        "raw_text": "Arjun Mehta | arjun.mehta@example.com\n\nSkills: JavaScript, TypeScript, React, Node.js, MongoDB, Express.js, REST API, Git\n\nEducation: B.Tech IT, VIT, 2023, CGPA 8.2",
        "skills": ["javascript", "typescript", "react", "node.js", "mongodb", "express",
                   "rest api", "git", "next.js"],
    },
    {
        "candidate_name": "Sneha Reddy",
        "email": "sneha.reddy@example.com",
        "phone": "+91 5432109876",
        "filename": "sneha_reddy_resume.pdf",
        "file_type": "pdf",
        "total_experience_months": 60,
        "education": [{"degree": "Master's", "college": "IIIT Hyderabad", "year": "2019", "gpa": "8.8"}],
        "experience": [
            {"title": "Data Engineer", "company": "BigData Corp", "start_date": "Aug 2019", "end_date": "Present", "duration_months": 60, "description": "Apache Spark, Kafka, Airflow, AWS, Python, SQL."},
        ],
        "projects": [
            {"name": "Real-time Analytics Pipeline", "description": "Apache Kafka, Spark Streaming, AWS S3"},
            {"name": "ETL Framework", "description": "Apache Airflow, Python, PostgreSQL, AWS"},
        ],
        "certifications": [
            {"name": "AWS Solutions Architect Associate", "year": "2022"},
            {"name": "Google Cloud Professional Data Engineer", "year": "2023"},
        ],
        "raw_text": "Sneha Reddy | sneha.reddy@example.com\n\nSkills: Python, Apache Spark, Kafka, Airflow, AWS, GCP, SQL, PostgreSQL, Docker\n\nEducation: M.Tech Data Science, IIIT Hyderabad, 2019, CGPA 8.8",
        "skills": ["python", "apache spark", "apache kafka", "airflow", "aws", "gcp", "sql",
                   "postgresql", "docker", "data science", "machine learning"],
    },
]

DEMO_JOBS = [
    {
        "title": "Machine Learning Engineer",
        "company": "AI Innovations Ltd",
        "domain": "Machine Learning / AI",
        "raw_text": "Machine Learning Engineer\n\nRequired: Python, Machine Learning, Deep Learning, TensorFlow, NLP, SQL, Pandas\nPreferred: Kubernetes, Docker, AWS\n2+ years experience. Bachelor's or Master's degree.",
        "required_experience_years": 2,
        "education_requirement": "bachelor",
        "required_skills": [
            {"raw_skill": "Python", "normalized_skill": "python", "category": "programming_language", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "Machine Learning", "normalized_skill": "machine learning", "category": "ml_ai", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "Deep Learning", "normalized_skill": "deep learning", "category": "ml_ai", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "TensorFlow", "normalized_skill": "tensorflow", "category": "ml_ai", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "Natural Language Processing", "normalized_skill": "natural language processing", "category": "ml_ai", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "SQL", "normalized_skill": "sql", "category": "programming_language", "priority": "required", "importance_weight": 0.8},
            {"raw_skill": "Pandas", "normalized_skill": "pandas", "category": "data_engineering", "priority": "required", "importance_weight": 0.8},
            {"raw_skill": "Kubernetes", "normalized_skill": "kubernetes", "category": "devops", "priority": "preferred", "importance_weight": 0.7},
            {"raw_skill": "Docker", "normalized_skill": "docker", "category": "devops", "priority": "preferred", "importance_weight": 0.7},
            {"raw_skill": "AWS", "normalized_skill": "aws", "category": "cloud", "priority": "preferred", "importance_weight": 0.6},
        ],
    },
    {
        "title": "Senior Backend Developer",
        "company": "CloudScale Technologies",
        "domain": "Software Development",
        "raw_text": "Senior Backend Developer\n\nRequired: Java, Spring Boot, Docker, Kubernetes, PostgreSQL, REST API, Microservices\nPreferred: AWS, Redis, CI/CD\n3+ years experience.",
        "required_experience_years": 3,
        "education_requirement": "bachelor",
        "required_skills": [
            {"raw_skill": "Java", "normalized_skill": "java", "category": "programming_language", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "Spring Boot", "normalized_skill": "spring boot", "category": "framework", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "Docker", "normalized_skill": "docker", "category": "devops", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "Kubernetes", "normalized_skill": "kubernetes", "category": "devops", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "PostgreSQL", "normalized_skill": "postgresql", "category": "database", "priority": "required", "importance_weight": 0.8},
            {"raw_skill": "REST API", "normalized_skill": "rest api", "category": "methodology", "priority": "required", "importance_weight": 0.8},
            {"raw_skill": "Microservices", "normalized_skill": "microservices", "category": "methodology", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "AWS", "normalized_skill": "aws", "category": "cloud", "priority": "preferred", "importance_weight": 0.7},
            {"raw_skill": "Redis", "normalized_skill": "redis", "category": "database", "priority": "preferred", "importance_weight": 0.7},
            {"raw_skill": "CI/CD", "normalized_skill": "ci/cd", "category": "devops", "priority": "preferred", "importance_weight": 0.6},
        ],
    },
    {
        "title": "Full Stack Developer",
        "company": "ProductHive",
        "domain": "Software Development",
        "raw_text": "Full Stack Developer\n\nRequired: React, JavaScript, TypeScript, Node.js, MongoDB, REST API, Git\nPreferred: Next.js, Docker\n1+ years experience.",
        "required_experience_years": 1,
        "education_requirement": "bachelor",
        "required_skills": [
            {"raw_skill": "React", "normalized_skill": "react", "category": "framework", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "JavaScript", "normalized_skill": "javascript", "category": "programming_language", "priority": "required", "importance_weight": 1.0},
            {"raw_skill": "Node.js", "normalized_skill": "node.js", "category": "framework", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "MongoDB", "normalized_skill": "mongodb", "category": "database", "priority": "required", "importance_weight": 0.8},
            {"raw_skill": "REST API", "normalized_skill": "rest api", "category": "methodology", "priority": "required", "importance_weight": 0.8},
            {"raw_skill": "TypeScript", "normalized_skill": "typescript", "category": "programming_language", "priority": "required", "importance_weight": 0.9},
            {"raw_skill": "Git", "normalized_skill": "git", "category": "devops", "priority": "required", "importance_weight": 0.7},
            {"raw_skill": "Next.js", "normalized_skill": "next.js", "category": "framework", "priority": "preferred", "importance_weight": 0.6},
            {"raw_skill": "Docker", "normalized_skill": "docker", "category": "devops", "priority": "preferred", "importance_weight": 0.5},
        ],
    },
]


def seed(app=None):
    if app is None:
        _app = create_app()
        with _app.app_context():
            db.create_all()
            upgrade_screening_schema()
            _do_seed()
    else:
        db.create_all()
        upgrade_screening_schema()
        _do_seed()


def _do_seed():
    demo_candidate = User.query.filter_by(email="demo_candidate@resumeiq.demo").first()
    if not demo_candidate:
        demo_candidate = User(email="demo_candidate@resumeiq.demo", full_name="Demo Candidate", role="candidate", is_demo=True)
        demo_candidate.set_password("demo1234")
        db.session.add(demo_candidate)

    demo_recruiter = User.query.filter_by(email="demo_recruiter@resumeiq.demo").first()
    if not demo_recruiter:
        demo_recruiter = User(email="demo_recruiter@resumeiq.demo", full_name="Demo Recruiter", role="recruiter", is_demo=True)
        demo_recruiter.set_password("demo1234")
        db.session.add(demo_recruiter)

    db.session.flush()

    jobs = []
    for jd in DEMO_JOBS:
        job = Job(
            user_id=demo_recruiter.id,
            title=jd["title"],
            company=jd["company"],
            domain=jd["domain"],
            raw_text=jd["raw_text"],
            required_experience_years=jd["required_experience_years"],
            education_requirement=jd["education_requirement"],
            responsibilities_json=json.dumps([]),
            extraction_status="done",
            is_demo=True,
        )
        db.session.add(job)
        db.session.flush()

        for skill_data in jd["required_skills"]:
            js = JobSkill(
                job_id=job.id,
                raw_skill=skill_data["raw_skill"],
                normalized_skill=skill_data["normalized_skill"],
                category=skill_data["category"],
                priority=skill_data["priority"],
                importance_weight=skill_data["importance_weight"],
            )
            db.session.add(js)
        jobs.append(job)

    db.session.flush()

    screening = Screening(
        user_id=demo_recruiter.id,
        name="Demo screening",
        job_title=jobs[0].title,
        job_text=jobs[0].raw_text,
    )
    db.session.add(screening)
    db.session.flush()

    engine = MatchingEngine(weights={"tfidf": 0.25, "semantic": 0.30, "kg": 0.25, "experience": 0.20})

    for resume_data in DEMO_RESUMES:
        resume = Resume(
            user_id=demo_candidate.id,
            filename=resume_data["filename"],
            file_type=resume_data["file_type"],
            file_size=50000,
            raw_text=resume_data["raw_text"],
            extraction_status="done",
            is_demo=True,
            candidate_name=resume_data["candidate_name"],
            email=resume_data["email"],
            phone=resume_data["phone"],
            education_json=json.dumps(resume_data["education"]),
            experience_json=json.dumps(resume_data["experience"]),
            projects_json=json.dumps(resume_data["projects"]),
            certifications_json=json.dumps(resume_data["certifications"]),
            total_experience_months=resume_data["total_experience_months"],
        )
        db.session.add(resume)
        db.session.flush()

        for skill_name in resume_data["skills"]:
            db.session.add(ExtractedSkill(
                resume_id=resume.id,
                raw_skill=skill_name,
                normalized_skill=skill_name,
                category="other",
                confidence=1.0,
                source_section="skills",
                evidence_text=f"{skill_name} found in skills section",
            ))

        db.session.flush()

        job = jobs[0]
        from sqlalchemy.orm import Session
        job_skills_clean = [s.to_dict() for s in JobSkill.query.filter_by(job_id=job.id).all()]

        result = engine.run(
            resume_text=resume_data["raw_text"],
            job_text=job.raw_text,
            resume_data={"education": resume_data["education"], "experience": resume_data["experience"],
                         "projects": resume_data["projects"], "total_experience_months": resume_data["total_experience_months"]},
            job_data={"required_experience_years": job.required_experience_years,
                      "education_requirement": job.education_requirement, "responsibilities": []},
            candidate_skills=resume_data["skills"],
            job_skills=job_skills_clean,
        )

        explanation = generate_explanation(
            result,
            resume_data={"candidate_name": resume_data["candidate_name"],
                         "education": resume_data["education"], "experience": resume_data["experience"]},
            job_data={"title": job.title},
        )

        skill_gaps_data = generate_skill_gaps(
            skill_matches=result["skill_matches"],
            job_skills=job_skills_clean,
            resume_data={},
        )

        analysis = Analysis(
            resume_id=resume.id, job_id=job.id, user_id=demo_recruiter.id,
            screening_id=screening.id,
            status="done",
            overall_score=result["overall_score"], match_label=result["match_label"], match_color=result["match_color"],
            tfidf_score=result["tfidf_score"], semantic_score=result["semantic_score"],
            kg_score=result["kg_score"], experience_score=result["experience_score"],
            weight_tfidf=0.25, weight_semantic=0.30, weight_kg=0.25, weight_experience=0.20,
            total_requirements=result["total_requirements"],
            fully_matched_count=result["fully_matched_count"],
            partially_matched_count=result["partially_matched_count"],
            transferable_count=result["transferable_count"],
            missing_count=result["missing_count"],
            strengths_json=json.dumps(explanation["strengths"]),
            weaknesses_json=json.dumps(explanation["weaknesses"]),
            summary=explanation["summary"],
            experience_match_json=json.dumps(result["experience_match"]),
            education_match_json=json.dumps(result["education_match"]),
        )
        db.session.add(analysis)
        db.session.flush()

        for sm in result["skill_matches"]:
            db.session.add(SkillMatch(
                analysis_id=analysis.id,
                job_skill=sm["job_skill"], job_skill_priority=sm.get("job_skill_priority"),
                match_status=sm["match_status"], matched_candidate_skill=sm.get("matched_candidate_skill"),
                transfer_path=sm.get("transfer_path"), match_score=sm.get("match_score"),
                evidence_json=json.dumps(sm.get("evidence", [])),
            ))

        for sg in skill_gaps_data:
            db.session.add(SkillGap(
                analysis_id=analysis.id,
                skill=sg["skill"], gap_type=sg["gap_type"], priority=sg["priority"],
                reason=sg["reason"], learning_direction=sg["learning_direction"],
                estimated_learning_weeks=sg["estimated_learning_weeks"],
                related_resources_json=json.dumps(sg.get("related_resources", [])),
            ))

    completed = Analysis.query.filter_by(screening_id=screening.id, status="done").all()
    screening.candidate_count = len(completed)
    screening.average_score = round(
        sum(analysis.overall_score or 0 for analysis in completed) /
        max(len(completed), 1),
        1,
    )
    db.session.commit()
    print("Demo data seeded successfully.")
    print("  demo_candidate@resumeiq.demo / demo1234")
    print("  demo_recruiter@resumeiq.demo / demo1234")


if __name__ == "__main__":
    seed()
