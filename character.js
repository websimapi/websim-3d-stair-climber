import * as THREE from 'three';
import { staircases, characters } from './main.js';

// Create a character for a user
export function createCharacter(scene, userId, username, steps = 0) {
  if (characters.has(userId)) {
    console.log(`Character for ${username} already exists, skipping creation`);
    return; // Already exists
  }
  
  if (!username) {
    console.warn("Missing username for", userId);
    return; // Skip if username is missing
  }

  console.log(`Creating character for ${username} at step ${steps}`);
  
  // Create character
  const characterGroup = new THREE.Group();

  // Body
  const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1, 4, 8);
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(Math.random(), 0.7, 0.5)
  });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 0.5;
  body.castShadow = true;
  characterGroup.add(body);

  // Head
  const headGeometry = new THREE.SphereGeometry(0.4, 16, 16);
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0xFFD700 });
  const head = new THREE.Mesh(headGeometry, headMaterial);
  head.position.y = 1.3;
  head.castShadow = true;
  characterGroup.add(head);

  // Username label
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.font = '36px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(username, 128, 40);
  
  // Add "offline" indicator if user is not present
  if (userId.startsWith('offline-')) {
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '24px Arial';
    ctx.fillText('(offline)', 128, 60);
  }
  
  const texture = new THREE.CanvasTexture(canvas);
  const labelMaterial = new THREE.SpriteMaterial({ map: texture });
  const label = new THREE.Sprite(labelMaterial);
  label.position.y = 2.2;
  label.scale.set(4, 1, 1);
  characterGroup.add(label);

  // Get user's staircase position
  const staircase = staircases.get(userId);
  if (staircase) {
    characterGroup.position.x = staircase.group.position.x;
  }

  // Position on the current step
  characterGroup.position.y = steps * 1 + 1.6; // Height of step + half character height
  characterGroup.position.z = steps * 2;
  scene.add(characterGroup);

  characters.set(userId, {
    group: characterGroup,
    username: username,
    y: characterGroup.position.y,
    z: characterGroup.position.z,
    targetY: characterGroup.position.y,
    targetZ: characterGroup.position.z,
    bounceHeight: 0,
    bouncing: false,
    isOffline: userId.startsWith('offline-')
  });
}

// Animate the character moving up a step
export function animateCharacterUp(userId) {
  if (!characters.has(userId)) return;
  const character = characters.get(userId);
  character.bouncing = true;
  character.bounceHeight = 0;
}

// Update character positions
export function updateCharacters(deltaTime) {
  characters.forEach(character => {
    // Smooth position interpolation
    character.group.position.y += (character.targetY - character.group.position.y) * 3 * deltaTime;
    character.group.position.z += (character.targetZ - character.group.position.z) * 3 * deltaTime;

    // Bounce animation
    if (character.bouncing) {
      character.bounceHeight += deltaTime * 10;
      if (character.bounceHeight >= Math.PI) {
        character.bounceHeight = 0;
        character.bouncing = false;
      } else {
        const bounceOffset = Math.sin(character.bounceHeight) * 0.5;
        character.group.position.y += bounceOffset;
      }
    }
  });
}