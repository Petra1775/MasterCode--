const NOTE_PAGES = [
    {
        title: 'What is a pointer?',
        body: 'A pointer is a variable that stores the memory address of another variable. It lets a program access or change a value through that address. Think of a variable as a house and a pointer as the address of that house.',
        code: 'int score = 90;\nint* ptr = &score;'
    },
    {
        title: 'Memory address',
        body: 'Every variable lives at an address in memory. The address-of operator & obtains that address. The printed address is different between runs and computers.',
        code: 'int age = 20;\ncout << &age;'
    },
    {
        title: 'The & and * operators',
        body: '& gets the address of a variable. * declares a pointer or, when used with a pointer expression, dereferences it to access the value stored at that address.',
        code: 'int number = 5;\nint* ptr = &number;\ncout << *ptr;  // 5'
    },
    {
        title: 'Code example',
        body: 'This complete program stores the address of number in ptr, then reads the value through the pointer.',
        code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int number = 42;\n    int* ptr = &number;\n    cout << *ptr;\n    return 0;\n}\n// Output: 42'
    },
    {
        title: 'Common mistakes',
        body: 'Do not dereference an uninitialized pointer or use a pointer after its object is gone. Remember that ptr is an address while *ptr is the value. Use nullptr when a pointer has no valid target, and check before dereferencing.',
        code: 'int* ptr = nullptr;\nif (ptr != nullptr) {\n    cout << *ptr;\n}'
    }
];

export function drawNotes(scene, screen) {
    const index = Math.max(0, Math.min(NOTE_PAGES.length - 1, screen - 7));
    const note = NOTE_PAGES[index];
    scene.overlay('Pointer Notes');
    scene.homeButton();

    const topics = NOTE_PAGES.map((item, i) => [item.title, i]);
    topics.forEach(([label, i]) => {
        scene.button(350, 225 + i * 72, 270, 54, label, () => scene.show(7 + i), i === index);
    });

    // Give the reading area its own card so the lesson is distinct from the topic list.
    scene.rounded(805, 415, 570, 420, 0xfffbf3, 0xd2bd95);
    scene.text(790, 225, note.title, 25, '#43291f', { fontStyle: 'bold', wordWrap: { width: 520 }, align: 'center' }).setOrigin(0.5);
    // Keep the explanation in a dedicated band above the code sample.
    scene.text(545, 270, note.body, 15, '#3d3027', { wordWrap: { width: 500 }, lineSpacing: 2 });

    const codePanel = scene.add.rectangle(805, 485, 530, 145, 0x182b3b).setStrokeStyle(3, 0xb58b4e);
    scene.ui.add(codePanel);
    const codeSize = note.code.split('\n').length > 6 ? 13 : 15;
    scene.text(555, 420, note.code, codeSize, '#f3f1e9', { fontFamily: 'Consolas, monospace', lineSpacing: 2, wordWrap: { width: 490, useAdvancedWrap: true } });

    scene.button(735, 610, 125, 42, 'Previous', () => scene.show(Math.max(7, screen - 1)), index === 0);
    scene.button(875, 610, 125, 42, 'Next', () => scene.show(Math.min(11, screen + 1)), index === NOTE_PAGES.length - 1);
}
