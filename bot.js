const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const startDate = new Date('2026-05-24T10:00:00Z');
const endDate = new Date('2026-06-13T18:00:00Z');

// Committing common files first
console.log('Committing common files...');
try {
  execSync('git add package.json package-lock.json turbo.json .gitignore .npmrc README.md docker-compose.yml');
  const envDate = `GIT_AUTHOR_DATE="${startDate.toISOString()}" GIT_COMMITTER_DATE="${startDate.toISOString()}"`;
  execSync(`git commit -m "chore: setup project common files"`, {
    env: { ...process.env, GIT_AUTHOR_DATE: startDate.toISOString(), GIT_COMMITTER_DATE: startDate.toISOString() }
  });
} catch (e) {
  console.log('Error committing common files', e.message);
}

const files = execSync('git ls-files --others --exclude-standard').toString().split('\n').filter(Boolean);

let commitMessages = [
  "feat: add new feature",
  "fix: resolve bug",
  "chore: update dependencies",
  "docs: update documentation",
  "refactor: improve code structure",
  "style: formatting changes",
  "test: add unit tests",
  "perf: improve performance",
  "ci: update CI pipelines",
  "build: update build configuration"
];

function getRandomMessage(file) {
  const base = commitMessages[Math.floor(Math.random() * commitMessages.length)];
  return `${base} in ${file || 'project'}`;
}

let currentDate = new Date(startDate);
currentDate.setDate(currentDate.getDate() + 1);

let totalCommitsMade = 0;
let fileIndex = 0;

const days = 20; // May 25 to June 13
const commitsPerDay = 35; // 35 * 20 = 700 commits

for (let i = 0; i <= days; i++) {
  const dateStr = currentDate.toISOString();
  console.log(`Processing date: ${dateStr}`);
  
  const dailyCommits = Math.floor(Math.random() * (39 - 25 + 1)) + 25; // Random between 25 and 39
  
  for (let j = 0; j < dailyCommits; j++) {
    // Add time offset
    const commitDate = new Date(currentDate);
    commitDate.setHours(10 + Math.floor(Math.random() * 8));
    commitDate.setMinutes(Math.floor(Math.random() * 60));
    
    let fileToCommit;
    let message;
    
    if (fileIndex < files.length) {
      fileToCommit = files[fileIndex];
      execSync(`git add "${fileToCommit}"`);
      message = `feat: add ${path.basename(fileToCommit)}`;
      fileIndex++;
    } else {
      // If we run out of files, update a dummy file to keep generating commits
      fileToCommit = 'commits.log';
      fs.appendFileSync(fileToCommit, `Commit ${totalCommitsMade} on ${commitDate.toISOString()}\n`);
      execSync(`git add "${fileToCommit}"`);
      message = getRandomMessage();
    }
    
    try {
      execSync(`git commit -m "${message}"`, {
        env: { ...process.env, GIT_AUTHOR_DATE: commitDate.toISOString(), GIT_COMMITTER_DATE: commitDate.toISOString() }
      });
      totalCommitsMade++;
    } catch (e) {
       console.log('Error committing:', e.message);
    }
  }
  
  currentDate.setDate(currentDate.getDate() + 1);
}

console.log(`Total commits made: ${totalCommitsMade}`);
console.log('Pushing to remote...');
try {
  execSync('git push -u origin master');
} catch (e) {
  console.log('Error pushing', e.message);
}
