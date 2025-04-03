import * as THREE from 'three';
import { staircases, characters } from './main.js';
import { getUnlockedColorForSteps } from './database.js';

// Create a staircase for a user
export function createStaircase(scene, userId, username, steps = 0, stairColor) {
  if (staircases.has(userId)) {
    console.log(`Staircase for ${username} already exists, skipping creation`);
    return; // Already exists
  }

  console.log(`Creating staircase for ${username} at step ${steps} with color ${stairColor}`);
  
  const stairsGroup = new THREE.Group();
  
  // Position the staircase with some spacing
  const userIndex = staircases.size;
  const xPos = (userIndex - Math.floor(staircases.size / 2)) * 10;
  stairsGroup.position.set(xPos, 0, 0);
  
  // If this is an offline user, make the staircase slightly transparent
  const isOfflineUser = userId.startsWith('offline-');
  if (isOfflineUser) {
    stairsGroup.traverse(function(child) {
      if (child.isMesh) {
        child.material.transparent = true;
        child.material.opacity = 0.7;
      }
    });
  }
  
  scene.add(stairsGroup);

  staircases.set(userId, {
    group: stairsGroup,
    steps: steps,
    username: username,
    color: stairColor || getUnlockedColorForSteps(steps),
    isOffline: isOfflineUser
  });

  updateStaircase(userId, steps);
}

// Update an existing staircase
export function updateStaircase(userId, steps) {
  if (!staircases.has(userId)) return;

  const staircase = staircases.get(userId);
  console.log(`Updating staircase for ${staircase.username} to ${steps} steps`);
  
  const stairsGroup = staircase.group;

  // Clear existing stairs
  while (stairsGroup.children.length > 0) {
    stairsGroup.remove(stairsGroup.children[0]);
  }

  const stairWidth = 3;
  const stairHeight = 1;
  const stairDepth = 2;

  // Get the stair color based on user's progress
  const stairColor = staircase.color || getUnlockedColorForSteps(steps);
  
  // Create base step
  let stairGeometry = new THREE.BoxGeometry(stairWidth, stairHeight, stairDepth);
  let stairMaterial = new THREE.MeshStandardMaterial({ color: stairColor });

  // Create steps
  for (let i = 0; i <= steps; i++) {
    const step = new THREE.Mesh(stairGeometry, stairMaterial);
    step.position.set(0, i * stairHeight, i * stairDepth);
    step.castShadow = true;
    step.receiveShadow = true;
    stairsGroup.add(step);
  }

  // Update character position if it exists
  if (characters.has(userId)) {
    const character = characters.get(userId);
    character.targetY = steps * stairHeight + 1.6; // Height of step + half character height
    character.targetZ = steps * stairDepth;
  }

  staircase.steps = steps;
  staircase.color = stairColor;
}