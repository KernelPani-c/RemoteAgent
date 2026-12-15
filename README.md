# RemoteAgent
sudo apt update
sudo apt install git -y
git clone "url"
cd YOUR_REPOSITORY_FOLDER
npm install
nano .env
BACKEND_URL=https://your-backend-url
AGENT_ID=DR-SERVER-01
AGENT_TOKEN=your-unique-secret-token

start agent
node agent.js
