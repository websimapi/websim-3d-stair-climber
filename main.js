import { setupScene } from './scene.js';
import { createCharacter, updateCharacters, animateCharacterUp } from './character.js';
import { createStaircase, updateStaircase } from './staircase.js';
import { initializeDatabase, handleSpacePress, updateLeaderboard } from './database.js';

// Global maps to track entities
export const staircases = new Map();
export const characters = new Map();

// Global constants
export const CLIMBER_TYPE = 'stair_climber_v1';

// Setup scene, camera, renderer and controls
const { scene, camera, renderer, controls, animate } = setupScene();

// Handle keyboard input
const keyState = {};
window.addEventListener('keydown', event => {
  keyState[event.code] = true;
  if (event.code === 'Space' && !event.repeat) {
    handleSpacePress();
  }
});

window.addEventListener('keyup', event => {
  keyState[event.code] = false;
});

// Handle window resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Initialize the database and subscribe to updates
initializeDatabase(updateUI);

// Update UI function for handling database updates
function updateUI(climbers) {
  // Create/update staircases and characters for all climbers
  climbers.forEach(climber => {
    if (!staircases.has(climber.id)) {
      createStaircase(scene, climber.id, climber.username, climber.steps);
      createCharacter(scene, climber.id, climber.username, climber.steps);
    } else {
      updateStaircase(climber.id, climber.steps);
    }
  });

  // Update leaderboard
  updateLeaderboard(climbers);

  // Update camera to follow current user's character
  updateCameraTarget(climbers, controls);
}

// Update camera to follow current user's character
function updateCameraTarget(climbers, controls) {
  const myClimber = climbers.find(climber => climber.isMyRecord);
  if (myClimber && characters.has(myClimber.id)) {
    const character = characters.get(myClimber.id);
    controls.target.set(
      character.group.position.x,
      character.group.position.y,
      character.group.position.z
    );
  }
}

// Start the animation loop
animate();

