# RemoteAgent

## Deployment on  Server

### 1. Update Ubuntu and install Git

sudo apt update
sudo apt install git -y

### 2. Install Node.js and npm

Install the compatible Node.js LTS version required by the project.

Verify:
node -v
npm -v


### 3. Clone the repository

git clone YOUR_GITHUB_REPOSITORY_URL
cd YOUR_REPOSITORY_FOLDER

### 4. Install dependencies

npm install

### 5. Configure environment variables

Create the `.env` file:

nano .env

Add your server-specific configuration:

env
BACKEND_URL=https://your-backend-url
AGENT_ID=DR-SERVER-01
AGENT_TOKEN=your-unique-secret-token ->"openssl rand -hex 32"

Save the file.

### 6. Start the agent

node agent.js

The agent should now connect to the central DR backend.

### 7. Verify agent status

Check the DR Dashboard to confirm that the server agent is connected.
