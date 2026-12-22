import io
import shutil
import tempfile
import unittest

from app import create_app, db
from app.config import Config
from app.nlp.resume_parser import _duration_to_months, _extract_education
from app.nlp.skill_extractor import _extract_education_requirement, extract_job_skills


class ParsingTestCase(unittest.TestCase):
    def test_ordinary_words_are_not_degrees(self):
        self.assertEqual(_extract_education("Managed teams and programs. Happy to be here."), [])
        self.assertEqual(_extract_education_requirement("You will be great with systems"), "any")

    def test_real_degrees_are_found(self):
        for text, degree in [("B.Tech CS, 2022", "Bachelor's"), ("B.E. Computer", "Bachelor's"),
                             ("MS in Data Science", "Master's"), ("M.Tech 2020", "Master's")]:
            self.assertEqual(_extract_education(text)[0]["degree"], degree, text)
        self.assertEqual(_extract_education_requirement("Bachelor's or Master's degree"), "bachelor's")
        self.assertEqual(_extract_education_requirement("Master's degree in CS"), "master's")

    def test_duration_counts_months(self):
        self.assertEqual(_duration_to_months("Jun 2021", "Dec 2021"), 6)
        self.assertEqual(_duration_to_months("2020", "2022"), 24)

    def test_skill_is_counted_once(self):
        result = extract_job_skills("Required: Python.\nPython experience is a plus.")
        names = [s["normalized_skill"] for s in result["required"] + result["preferred"]]
        self.assertEqual(names, ["python"])


class AccessTestCase(unittest.TestCase):
    def setUp(self):
        self.uploads = tempfile.mkdtemp()

        class TestConfig(Config):
            TESTING = True
            SQLALCHEMY_DATABASE_URI = "sqlite://"
            JWT_SECRET_KEY = "test-jwt-secret-that-is-long-enough"
            UPLOAD_FOLDER = self.uploads

        self.context = create_app(TestConfig).app_context()
        self.context.push()
        db.create_all()
        self.client = self.context.app.test_client()
        self.owner = self._register("owner@example.com")
        self.other = self._register("other@example.com")
        self.resume_id = self._upload("resume.txt").get_json()["resume"]["id"]
        self.job_id = self.client.post("/api/job/create", headers=self.owner, json={
            "text": "Backend developer. Python and Docker. Bachelor's degree.",
        }).get_json()["job"]["id"]
        self.analysis_id = self.client.post("/api/analysis/run", headers=self.owner, json={
            "resume_id": self.resume_id, "job_id": self.job_id,
        }).get_json()["analysis"]["id"]

    def tearDown(self):
        db.session.remove()
        self.context.pop()
        shutil.rmtree(self.uploads)

    def _register(self, email):
        data = self.client.post("/api/auth/register", json={
            "email": email, "password": "secret1", "full_name": "Test User",
        }).get_json()
        return {"Authorization": f"Bearer {data['token']}"}

    def _upload(self, name, body=b"Jane Doe\nSkills: Python, SQL"):
        return self.client.post("/api/resume/upload", headers=self.owner,
                                data={"file": (io.BytesIO(body), name)})

    def test_other_users_cannot_reach_an_analysis_or_its_inputs(self):
        base = f"/api/analysis/{self.analysis_id}"
        for response in (
            self.client.get(base, headers=self.other),
            self.client.get(f"{base}/graph", headers=self.other),
            self.client.post(f"{base}/simulate", headers=self.other, json={"added_skills": ["docker"]}),
            self.client.get(f"/api/resume/{self.resume_id}", headers=self.other),
            self.client.post("/api/analysis/run", headers=self.other,
                             json={"resume_id": self.resume_id, "job_id": self.job_id}),
        ):
            self.assertEqual(response.status_code, 404)
        self.assertEqual(self.client.get(base, headers=self.owner).status_code, 200)

    def test_what_if_raises_the_score(self):
        response = self.client.post(f"/api/analysis/{self.analysis_id}/simulate",
                                    headers=self.owner, json={"added_skills": ["docker"]})
        self.assertGreater(response.get_json()["score_delta"], 0)

    def test_analysed_records_are_not_deleted(self):
        for path in (f"/api/resume/{self.resume_id}", f"/api/job/{self.job_id}"):
            self.assertEqual(self.client.delete(path, headers=self.owner).status_code, 409)

    def test_non_latin_filename_and_unreadable_file(self):
        self.assertEqual(self._upload("बायो.txt").status_code, 201)
        self.assertEqual(self._upload("empty.txt", b"").status_code, 422)


if __name__ == "__main__":
    unittest.main()
