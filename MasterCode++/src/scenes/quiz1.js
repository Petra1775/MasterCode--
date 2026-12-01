export const QUIZZES = {
    1: [
        { q: 'What does a pointer store?', choices: ['A memory address', 'A whole program', 'Only text'], answer: 0 },
        { q: 'Which operator gets a variable address?', choices: ['*', '&', '%'], answer: 1 },
        { q: 'Which declaration makes an integer pointer?', choices: ['int p;', 'int* p;', 'pointer int p;'], answer: 1 }
    ],
    2: [
        { q: 'Given int score = 12; int* p = &score; what is *p?', choices: ['The address of p', '12', 'A null pointer'], answer: 1 },
        { q: 'What is a safe initial value for a pointer with no target?', choices: ['nullptr', '0.5', '&nullptr'], answer: 0 },
        { q: 'What does *ptr do in an expression?', choices: ['Dereferences ptr', 'Finds a variable name', 'Creates a reference'], answer: 0 }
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
