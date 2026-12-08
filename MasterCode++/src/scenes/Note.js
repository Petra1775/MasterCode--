import { element, openPanel, panelButton } from '../ui/overlay.js';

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
    const panel = openPanel(scene, { title: 'Pointer Notes', subtitle: 'Browse clear explanations and C++ examples.', closeLabel: '← Home', onClose: () => scene.show(3) });
    const layout = element('div', 'cm-notes-layout');
    const topics = element('nav', 'cm-note-topics');
    topics.setAttribute('aria-label', 'Pointer note topics');
    NOTE_PAGES.forEach((item, i) => {
        const topic = panelButton(item.title, () => scene.show(7 + i), i === index ? 'primary' : 'secondary');
        if (i === index) topic.setAttribute('aria-current', 'page');
        topics.append(topic);
    });
    const content = element('article', 'cm-note-content');
    content.append(element('h2', '', note.title), element('p', '', note.body));
    const code = element('pre', 'cm-code'); code.textContent = note.code; code.setAttribute('aria-label', 'C++ code example');
    content.append(code); layout.append(topics, content); panel.body.append(layout);
    panel.footer.append(
        panelButton('Previous', () => scene.show(Math.max(7, screen - 1))),
        panelButton('Next', () => scene.show(Math.min(11, screen + 1)), 'primary')
    );
    panel.footer.children[0].disabled = index === 0;
    panel.footer.children[1].disabled = index === NOTE_PAGES.length - 1;
}
