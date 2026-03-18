"""Backend API tests for Antigravity IDE"""
import pytest
import requests
import time

class TestHealthCheck:
    """Health check endpoint tests"""
    
    def test_health_check(self, base_url, api_client):
        """Test GET /api/ returns 200"""
        response = api_client.get(f"{base_url}/api/")
        assert response.status_code == 200, f"Health check failed with status {response.status_code}"
        data = response.json()
        assert "message" in data
        assert data["message"] == "Antigravity IDE API"
        print("✓ Health check passed")


class TestProjects:
    """Project API tests"""
    
    def test_seed_data(self, base_url, api_client):
        """Test POST /api/seed creates seed data"""
        response = api_client.post(f"{base_url}/api/seed")
        assert response.status_code == 200, f"Seed failed with status {response.status_code}"
        data = response.json()
        assert data["status"] in ["seeded", "already seeded"]
        if data["status"] == "seeded":
            assert "project_id" in data
        print(f"✓ Seed data: {data['status']}")
    
    def test_get_projects_returns_demo_project(self, base_url, api_client):
        """Test GET /api/projects returns seeded Demo Project"""
        response = api_client.get(f"{base_url}/api/projects")
        assert response.status_code == 200, f"Get projects failed with status {response.status_code}"
        
        projects = response.json()
        assert isinstance(projects, list)
        assert len(projects) > 0, "No projects found after seeding"
        
        demo_project = next((p for p in projects if p["name"] == "Demo Project"), None)
        assert demo_project is not None, "Demo Project not found"
        assert "id" in demo_project
        assert "description" in demo_project
        assert "created_at" in demo_project
        
        # Store for other tests
        pytest.demo_project_id = demo_project["id"]
        print(f"✓ Found Demo Project with ID: {demo_project['id']}")
    
    def test_create_new_project(self, base_url, api_client):
        """Test POST /api/projects creates a new project"""
        new_project = {
            "name": "TEST_New_Project",
            "description": "Test project for testing"
        }
        response = api_client.post(f"{base_url}/api/projects", json=new_project)
        assert response.status_code == 200, f"Create project failed with status {response.status_code}"
        
        project = response.json()
        assert project["name"] == new_project["name"]
        assert project["description"] == new_project["description"]
        assert "id" in project
        
        # Verify persistence with GET
        get_response = api_client.get(f"{base_url}/api/projects/{project['id']}")
        assert get_response.status_code == 200
        persisted = get_response.json()
        assert persisted["name"] == new_project["name"]
        
        # Store for cleanup
        pytest.test_project_id = project["id"]
        print(f"✓ Created and verified project: {project['id']}")
    
    def test_delete_project(self, base_url, api_client):
        """Test DELETE /api/projects/{id} deletes project"""
        if not hasattr(pytest, 'test_project_id'):
            pytest.skip("No test project to delete")
        
        project_id = pytest.test_project_id
        response = api_client.delete(f"{base_url}/api/projects/{project_id}")
        assert response.status_code == 200
        
        # Verify deletion
        get_response = api_client.get(f"{base_url}/api/projects/{project_id}")
        assert get_response.status_code == 404, "Project still exists after deletion"
        print(f"✓ Deleted project: {project_id}")


class TestFiles:
    """File API tests"""
    
    def test_get_files_returns_seeded_files(self, base_url, api_client):
        """Test GET /api/files/{project_id} returns seeded files including subfolders (v2.0)"""
        if not hasattr(pytest, 'demo_project_id'):
            pytest.skip("Demo project ID not available")
        
        project_id = pytest.demo_project_id
        response = api_client.get(f"{base_url}/api/files/{project_id}")
        assert response.status_code == 200, f"Get files failed with status {response.status_code}"
        
        files = response.json()
        assert isinstance(files, list)
        assert len(files) > 0, "No files found for Demo Project"
        
        # Check for expected seed files (v2.0 enhanced)
        file_names = [f["name"] for f in files]
        assert "README.md" in file_names, "README.md not found in seeded files"
        assert "App.js" in file_names, "App.js not found in seeded files"
        assert "Header.jsx" in file_names, "Header.jsx (v2.0 file) not found in seeded files"
        assert "config.json" in file_names, "config.json (v2.0 file) not found in seeded files"
        assert "utils.py" in file_names, "utils.py not found in seeded files"
        
        # Check for folders including components subfolder (v2.0)
        folders = [f for f in files if f["is_folder"]]
        folder_names = [f["name"] for f in folders]
        assert "src" in folder_names, "src folder not found"
        assert "components" in folder_names, "components folder (v2.0) not found"
        assert "styles" in folder_names, "styles folder not found"
        
        # Verify file structure
        sample_file = files[0]
        assert "id" in sample_file
        assert "name" in sample_file
        assert "path" in sample_file
        assert "content" in sample_file
        assert "language" in sample_file
        assert "is_folder" in sample_file
        
        # Verify components subfolder has correct parent_path
        components_folder = next((f for f in files if f["name"] == "components" and f["is_folder"]), None)
        if components_folder:
            assert components_folder["parent_path"] == "/src", "components folder should be under /src"
            assert components_folder["path"] == "/src/components", "components path incorrect"
        
        # Verify Header.jsx is in components folder
        header_file = next((f for f in files if f["name"] == "Header.jsx"), None)
        if header_file:
            assert header_file["parent_path"] == "/src/components", "Header.jsx should be in components folder"
            assert header_file["language"] == "javascript", "Header.jsx language should be javascript"
        
        print(f"✓ Found {len(files)} files for Demo Project (including {len(folders)} folders with subfolders)")
    
    def test_create_file(self, base_url, api_client):
        """Test POST /api/files creates a new file"""
        if not hasattr(pytest, 'demo_project_id'):
            pytest.skip("Demo project ID not available")
        
        new_file = {
            "project_id": pytest.demo_project_id,
            "name": "TEST_test.js",
            "path": "/TEST_test.js",
            "content": "console.log('test');",
            "language": "javascript",
            "is_folder": False,
            "parent_path": ""
        }
        response = api_client.post(f"{base_url}/api/files", json=new_file)
        assert response.status_code == 200, f"Create file failed with status {response.status_code}"
        
        file_data = response.json()
        assert file_data["name"] == new_file["name"]
        assert file_data["content"] == new_file["content"]
        assert "id" in file_data
        
        # Verify persistence
        get_response = api_client.get(f"{base_url}/api/files/{pytest.demo_project_id}")
        assert get_response.status_code == 200
        files = get_response.json()
        created_file = next((f for f in files if f["id"] == file_data["id"]), None)
        assert created_file is not None, "File not found after creation"
        assert created_file["content"] == new_file["content"]
        
        pytest.test_file_id = file_data["id"]
        print(f"✓ Created and verified file: {file_data['id']}")
    
    def test_update_file(self, base_url, api_client):
        """Test PUT /api/files/{file_id} updates file content"""
        if not hasattr(pytest, 'test_file_id'):
            pytest.skip("No test file to update")
        
        file_id = pytest.test_file_id
        update_data = {
            "content": "console.log('updated content');"
        }
        response = api_client.put(f"{base_url}/api/files/{file_id}", json=update_data)
        assert response.status_code == 200, f"Update file failed with status {response.status_code}"
        
        updated_file = response.json()
        assert updated_file["content"] == update_data["content"]
        assert "updated_at" in updated_file
        
        # Verify persistence
        get_response = api_client.get(f"{base_url}/api/files/{pytest.demo_project_id}")
        files = get_response.json()
        persisted_file = next((f for f in files if f["id"] == file_id), None)
        assert persisted_file["content"] == update_data["content"], "File update not persisted"
        
        print(f"✓ Updated file: {file_id}")
    
    def test_delete_file(self, base_url, api_client):
        """Test DELETE /api/files/{file_id} deletes file"""
        if not hasattr(pytest, 'test_file_id'):
            pytest.skip("No test file to delete")
        
        file_id = pytest.test_file_id
        response = api_client.delete(f"{base_url}/api/files/{file_id}")
        assert response.status_code == 200
        
        # Verify deletion
        get_response = api_client.get(f"{base_url}/api/files/{pytest.demo_project_id}")
        files = get_response.json()
        deleted_file = next((f for f in files if f["id"] == file_id), None)
        assert deleted_file is None, "File still exists after deletion"
        
        print(f"✓ Deleted file: {file_id}")


class TestChat:
    """Chat API tests"""
    
    def test_send_chat_message_openai(self, base_url, api_client):
        """Test POST /api/chat sends message and gets AI response (openai provider)"""
        chat_request = {
            "message": "What is 2+2? Answer with just the number.",
            "model_provider": "openai",
            "model_name": "gpt-5.2",
            "session_id": "test-session-openai",
            "project_id": getattr(pytest, 'demo_project_id', ''),
        }
        
        print("Sending chat message to OpenAI (may take 3-5 seconds)...")
        response = api_client.post(f"{base_url}/api/chat", json=chat_request, timeout=30)
        assert response.status_code == 200, f"Chat request failed with status {response.status_code}: {response.text}"
        
        data = response.json()
        assert "response" in data, "No response field in chat response"
        assert "session_id" in data
        assert "model_provider" in data
        assert data["model_provider"] == "openai"
        assert len(data["response"]) > 0, "Empty response from AI"
        
        print(f"✓ Chat response received: {data['response'][:100]}...")
        pytest.test_session_id = data["session_id"]
    
    def test_get_chat_history(self, base_url, api_client):
        """Test GET /api/chat/{session_id} returns chat history"""
        if not hasattr(pytest, 'test_session_id'):
            pytest.skip("No test session available")
        
        session_id = pytest.test_session_id
        response = api_client.get(f"{base_url}/api/chat/{session_id}")
        assert response.status_code == 200
        
        messages = response.json()
        assert isinstance(messages, list)
        assert len(messages) >= 2, "Expected at least user and assistant messages"
        
        # Verify message structure
        assert messages[0]["role"] == "user"
        assert messages[1]["role"] == "assistant"
        
        print(f"✓ Retrieved {len(messages)} messages from chat history")


class TestSearch:
    """File search tests (NEW v2.0 feature)"""
    
    def test_search_files(self, base_url, api_client):
        """Test POST /api/search searches across project files"""
        if not hasattr(pytest, 'demo_project_id'):
            pytest.skip("Demo project ID not available")
        
        search_request = {
            "project_id": pytest.demo_project_id,
            "query": "import",
            "is_regex": False
        }
        
        response = api_client.post(f"{base_url}/api/search", json=search_request)
        assert response.status_code == 200, f"Search failed with status {response.status_code}"
        
        data = response.json()
        assert "results" in data
        assert "total_matches" in data
        assert isinstance(data["results"], list)
        
        # Verify search results structure
        if len(data["results"]) > 0:
            result = data["results"][0]
            assert "file_id" in result
            assert "file_name" in result
            assert "file_path" in result
            assert "matches" in result
            assert isinstance(result["matches"], list)
            if len(result["matches"]) > 0:
                match = result["matches"][0]
                assert "line" in match
                assert "text" in match
        
        print(f"✓ Search found {data['total_matches']} matches across {len(data['results'])} files")
    
    def test_search_files_regex(self, base_url, api_client):
        """Test POST /api/search with regex search"""
        if not hasattr(pytest, 'demo_project_id'):
            pytest.skip("Demo project ID not available")
        
        search_request = {
            "project_id": pytest.demo_project_id,
            "query": r"function\s+\w+",
            "is_regex": True
        }
        
        response = api_client.post(f"{base_url}/api/search", json=search_request)
        assert response.status_code == 200, f"Regex search failed with status {response.status_code}"
        
        data = response.json()
        assert "results" in data
        assert "total_matches" in data
        
        print(f"✓ Regex search found {data['total_matches']} matches")


class TestCodeExecution:
    """Code execution tests (NEW v2.0 feature)"""
    
    def test_execute_python_code(self, base_url, api_client):
        """Test POST /api/execute simulates Python code execution via AI"""
        execute_request = {
            "code": "print('Hello, Antigravity!')\nprint(2 + 2)",
            "language": "python"
        }
        
        print("Executing code via AI (may take 3-5 seconds)...")
        response = api_client.post(f"{base_url}/api/execute", json=execute_request, timeout=30)
        assert response.status_code == 200, f"Execute failed with status {response.status_code}"
        
        data = response.json()
        assert "output" in data
        assert "status" in data
        assert "language" in data
        assert data["language"] == "python"
        assert len(data["output"]) > 0, "Empty output from code execution"
        
        print(f"✓ Code execution returned: {data['output'][:100]}...")
    
    def test_execute_javascript_code(self, base_url, api_client):
        """Test POST /api/execute with JavaScript code"""
        execute_request = {
            "code": "console.log('Hello'); console.log(5 * 10);",
            "language": "javascript"
        }
        
        print("Executing JavaScript via AI (may take 3-5 seconds)...")
        response = api_client.post(f"{base_url}/api/execute", json=execute_request, timeout=30)
        assert response.status_code == 200, f"Execute failed with status {response.status_code}"
        
        data = response.json()
        assert "output" in data
        assert data["language"] == "javascript"
        
        print(f"✓ JavaScript execution returned: {data['output'][:100]}...")


class TestAgents:
    """Agent API tests"""
    
    def test_create_agent(self, base_url, api_client):
        """Test POST /api/agents creates a new agent"""
        new_agent = {
            "name": "TEST_Coding_Agent",
            "task": "Write a simple hello world function in Python",
            "model_provider": "openai",
            "model_name": "gpt-5.2",
            "project_id": getattr(pytest, 'demo_project_id', '')
        }
        
        response = api_client.post(f"{base_url}/api/agents", json=new_agent)
        assert response.status_code == 200, f"Create agent failed with status {response.status_code}"
        
        agent = response.json()
        assert agent["name"] == new_agent["name"]
        assert agent["task"] == new_agent["task"]
        assert agent["status"] == "idle"
        assert "id" in agent
        
        pytest.test_agent_id = agent["id"]
        print(f"✓ Created agent: {agent['id']}")
    
    def test_get_agents(self, base_url, api_client):
        """Test GET /api/agents returns agent list"""
        response = api_client.get(f"{base_url}/api/agents")
        assert response.status_code == 200, f"Get agents failed with status {response.status_code}"
        
        agents = response.json()
        assert isinstance(agents, list)
        
        if hasattr(pytest, 'test_agent_id'):
            test_agent = next((a for a in agents if a["id"] == pytest.test_agent_id), None)
            assert test_agent is not None, "Created agent not found in agent list"
            assert "name" in test_agent
            assert "status" in test_agent
        
        print(f"✓ Retrieved {len(agents)} agents")
    
    def test_run_agent(self, base_url, api_client):
        """Test POST /api/agents/{id}/run executes agent (this may take 5-10 seconds)"""
        if not hasattr(pytest, 'test_agent_id'):
            pytest.skip("No test agent available")
        
        agent_id = pytest.test_agent_id
        print(f"Running agent {agent_id} (may take 5-10 seconds)...")
        
        response = api_client.post(f"{base_url}/api/agents/{agent_id}/run", timeout=30)
        assert response.status_code == 200, f"Run agent failed with status {response.status_code}: {response.text}"
        
        result = response.json()
        assert "status" in result
        assert result["status"] == "completed"
        assert "output" in result
        assert len(result["output"]) > 0, "Agent produced no output"
        
        # Agent run creates artifact - store for artifact tests
        pytest.test_artifact_agent_id = agent_id
        
        print(f"✓ Agent completed with output: {result['output'][:100]}...")
    
    def test_delete_agent(self, base_url, api_client):
        """Test DELETE /api/agents/{id} deletes agent"""
        if not hasattr(pytest, 'test_agent_id'):
            pytest.skip("No test agent to delete")
        
        agent_id = pytest.test_agent_id
        response = api_client.delete(f"{base_url}/api/agents/{agent_id}")
        assert response.status_code == 200
        
        # Verify deletion
        get_response = api_client.get(f"{base_url}/api/agents")
        agents = get_response.json()
        deleted_agent = next((a for a in agents if a["id"] == agent_id), None)
        assert deleted_agent is None, "Agent still exists after deletion"
        
        print(f"✓ Deleted agent: {agent_id}")


class TestArtifacts:
    """Artifact API tests (NEW v2.0 feature - artifact comments)"""
    
    def test_get_artifacts(self, base_url, api_client):
        """Test GET /api/artifacts returns artifact list"""
        response = api_client.get(f"{base_url}/api/artifacts")
        assert response.status_code == 200, f"Get artifacts failed with status {response.status_code}"
        
        artifacts = response.json()
        assert isinstance(artifacts, list)
        
        # If agent ran, there should be at least one artifact
        if hasattr(pytest, 'test_artifact_agent_id'):
            agent_artifacts = [a for a in artifacts if a.get("agent_id") == pytest.test_artifact_agent_id]
            if len(agent_artifacts) > 0:
                pytest.test_artifact_id = agent_artifacts[0]["id"]
                print(f"✓ Found {len(agent_artifacts)} artifact(s) for test agent")
        
        print(f"✓ Retrieved {len(artifacts)} total artifacts")
    
    def test_add_artifact_comment(self, base_url, api_client):
        """Test POST /api/artifacts/{id}/comments adds comment to artifact (NEW v2.0)"""
        if not hasattr(pytest, 'test_artifact_id'):
            pytest.skip("No test artifact available")
        
        artifact_id = pytest.test_artifact_id
        comment_data = {
            "text": "This is a great output! Well done.",
            "author": "Test User"
        }
        
        response = api_client.post(f"{base_url}/api/artifacts/{artifact_id}/comments", json=comment_data)
        assert response.status_code == 200, f"Add comment failed with status {response.status_code}"
        
        comment = response.json()
        assert "id" in comment
        assert comment["text"] == comment_data["text"]
        assert comment["author"] == comment_data["author"]
        assert "created_at" in comment
        
        # Verify comment was added to artifact
        get_response = api_client.get(f"{base_url}/api/artifacts")
        artifacts = get_response.json()
        artifact = next((a for a in artifacts if a["id"] == artifact_id), None)
        assert artifact is not None
        assert "comments" in artifact
        assert len(artifact["comments"]) > 0, "Comment not found in artifact"
        
        added_comment = next((c for c in artifact["comments"] if c["id"] == comment["id"]), None)
        assert added_comment is not None, "Comment not persisted in artifact"
        assert added_comment["text"] == comment_data["text"]
        
        print(f"✓ Added comment to artifact: {artifact_id}")
