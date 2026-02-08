"""
Setup script for Hand Gesture Mouse Controller backend.
Run this script to set up the Django project.
"""
import os
import sys
import subprocess

def run_command(command, description):
    """Run a shell command and handle errors."""
    print(f"\n{description}...")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        if result.stdout:
            print(result.stdout)
        return True
    except subprocess.CalledProcessError as e:
        print(f"Error: {e.stderr}")
        return False

def main():
    """Main setup function."""
    print("=" * 60)
    print("Hand Gesture Mouse Controller - Backend Setup")
    print("=" * 60)
    
    # Check Python version
    if sys.version_info < (3, 8):
        print("Error: Python 3.8 or higher is required")
        sys.exit(1)
    
    print(f"Python version: {sys.version}")
    
    # Check if virtual environment exists
    venv_path = os.path.join(os.path.dirname(__file__), 'venv')
    if not os.path.exists(venv_path):
        print("\nCreating virtual environment...")
        if not run_command(f"{sys.executable} -m venv venv", "Creating venv"):
            print("Failed to create virtual environment")
            sys.exit(1)
        print("Virtual environment created successfully!")
    else:
        print("\nVirtual environment already exists")
    
    # Determine activation command
    if sys.platform == 'win32':
        pip_cmd = os.path.join(venv_path, 'Scripts', 'pip.exe')
        python_cmd = os.path.join(venv_path, 'Scripts', 'python.exe')
    else:
        pip_cmd = os.path.join(venv_path, 'bin', 'pip')
        python_cmd = os.path.join(venv_path, 'bin', 'python')
    
    # Install dependencies
    print("\nInstalling dependencies...")
    if not run_command(f'"{pip_cmd}" install -r requirements.txt', "Installing packages"):
        print("Failed to install dependencies")
        sys.exit(1)
    
    print("\n" + "=" * 60)
    print("Setup completed successfully!")
    print("=" * 60)
    print("\nNext steps:")
    print("1. Activate virtual environment:")
    if sys.platform == 'win32':
        print("   venv\\Scripts\\activate")
    else:
        print("   source venv/bin/activate")
    print("\n2. Start the Django server:")
    print("   python manage.py runserver")
    print("\n3. The API will be available at http://localhost:8000")
    print("\n4. Start the frontend and connect to the backend")

if __name__ == '__main__':
    main()
