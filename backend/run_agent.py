from dotenv import load_dotenv
load_dotenv()

from livekit.agents import WorkerOptions, cli

from app.agents.interviewer_agent import entrypoint

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
