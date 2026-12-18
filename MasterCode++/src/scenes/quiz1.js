export const QUIZZES = {
    1: [
        { q: 'What is a function?', choices: ['A collection of statements that performs a task', 'A variable that stores text', 'A type of loop'], answer: 0 },
        { q: 'Which line declares a function with no return value?', choices: ['void greet();', 'greet();', 'return greet;'], answer: 0 },
        { q: 'Which line calls the function greet?', choices: ['void greet();', 'greet();', 'void greet() {'], answer: 1 }
    ],
    2: [
        { q: 'What does a function parameter receive?', choices: ['A value passed by the function call', 'The function name', 'A header file'], answer: 0 },
        { q: 'Which keyword sends a value back to the caller?', choices: ['return', 'send', 'output'], answer: 0 },
        { q: 'A variable declared inside a function is usually…', choices: ['local to that function', 'global to every function', 'a parameter'], answer: 0 }
    ]
};

export function startQuiz(level) {
    if (this.progress.completed.includes(level)) return this.message('Level complete', level === 1 ? 'You passed the quiz. Buy a kijang to continue your journey.' : 'Tok Wak has given you the Bunga Melur.');
    const questions = QUIZZES[level];
    this.activeQuizLevel = level;
    this.designBackgroundPage = level === 1 ? 17 : 21;
    this.busy = true;
    let index = 0, score = 0;
    const ask = () => {
        const item = questions[index];
        const choices = item.choices.map((label, i) => ({ label, onClick: () => {
            if (i === item.answer) score++;
            index++;
            if (index < questions.length) ask();
            else this.finishQuiz(level, score, questions.length);
        } }));
        this.choiceDialog(level === 1 ? `Easy Quiz  ${index + 1}/${questions.length}` : `Tok Wak’s Medium Quiz  ${index + 1}/${questions.length}`, item.q, choices);
    };
    ask();

}

export async function finishQuiz(level, score, total) {
    this.progress.quizScores.push({ level, score, total, date: new Date().toISOString() });
    if (score !== total) {
        await this.persist();
        this.designBackgroundPage = 18;
        return this.choiceDialog('Try again', `Score: ${score}/${total}. Answer every question correctly to pass this level.`, [{ label: 'Retry quiz', onClick: () => this.startQuiz(level) }, { label: 'Return to map', onClick: () => { this.activeQuizLevel = null; this.designBackgroundPage = null; this.busy = false; this.clearDialog(); } }]);
    }
    this.progress.completed.push(level);
    this.progress.coins += level === 1 ? 60 : 40;
    this.progress.xp += level === 1 ? 100 : 150;
    if (level === 2 && !this.progress.inventory.includes('Bunga Melur')) this.progress.inventory.push('Bunga Melur');
    await this.persist();
    this.choiceDialog('Level complete!', level === 1 ? 'All answers are correct! +60 coins and +100 XP. Spend 50 coins to buy a kijang.' : 'Tok Wak gives you the Bunga Melur! +40 coins and +150 XP.', [{ label: 'Return to map', onClick: () => { this.activeQuizLevel = null; this.designBackgroundPage = null; this.busy = false; this.clearDialog(); } }]);

}
