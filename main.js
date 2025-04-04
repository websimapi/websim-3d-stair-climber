import * as THREE from 'three';
import { setupScene } from './scene.js';
import { createCharacter, updateCharacters, animateCharacterUp } from './character.js';
import { createStaircase, updateStaircase } from './staircase.js';
import { initializeRealtime, handleSpacePress, updateLeaderboard } from './database.js';

// Global maps to track entities
export const staircases = new Map();
export const characters = new Map();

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

// Initialize the realtime connection and subscribe to updates
initializeRealtime(updateUI);

// Update UI function for handling realtime updates
function updateUI(presence) {
  const room = new WebsimSocket();
  // Create/update staircases and characters for all users
  Object.entries(presence).forEach(([userId, userData]) => {
    const username = userData.username || (room && room.peers && room.peers[userId]?.username);
    
    if (!username) {
      console.warn("Missing username for", userId);
      return; // Skip if username is missing
    }
    
    if (!staircases.has(userId)) {
      createStaircase(scene, userId, username, userData.steps || 0, userData.stairColor);
      createCharacter(scene, userId, username, userData.steps || 0);
    } else {
      updateStaircase(userId, userData.steps || 0);
    }
  });

  // Update leaderboard
  updateLeaderboard(presence);

  // Update camera to follow current user's character
  updateCameraTarget();
}

// Update camera to follow current user's character
function updateCameraTarget() {
  const room = new WebsimSocket();
  if (room && room.clientId && characters.has(room.clientId)) {
    const character = characters.get(room.clientId);
    if (character && character.group) {
      controls.target.set(
        character.group.position.x,
        character.group.position.y,
        character.group.position.z
      );
      
      // Also position the camera in a good spot to see the current player
      const offset = new THREE.Vector3(5, 15, 15);
      camera.position.set(
        character.group.position.x + offset.x,
        character.group.position.y + offset.y,
        character.group.position.z + offset.z
      );
    }
  }
}

// Start the animation loop
animate();