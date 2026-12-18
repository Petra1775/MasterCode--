import { element, openPanel, panelButton } from '../ui/overlay.js';

const PAGES = [
  { title: 'Modular programming', summary: 'Modular programming breaks a program into smaller, manageable modules called functions.', sections: [
    { type: 'text', text: 'Each function does one job, like the places in Kota Jelasin: the shop sells, the harbor ships, the palace rules. It improves the maintainability of programs and simplifies the process of writing them. It is the coding side of decomposition: breaking a big problem into smaller sub-problems.' },
    { type: 'diagram' },
    { type: 'callout', title: 'Remember', text: 'A function is a collection of statements that performs one task.' }
  ]},
  { title: 'Types of functions', summary: 'C++ has built-in library functions and user-defined functions.', sections: [
    { type: 'table', headers: ['Group', 'Who writes it', 'Examples'], rows: [
      ['Built-in / library functions', 'Already provided by C++', 'sqrt(), pow(), abs()'],
      ['User-defined functions', 'Written by the programmer (our focus)', 'InputData(), calWages()']
    ]},
    { type: 'text', text: 'User-defined functions come in three kinds: without parameters, without parameters but with a return value, and with parameters. See “Types of user-defined functions”.' },
    { type: 'callout', title: 'Tip', text: 'If C++ already has the function you need, use it; write your own when you need a custom job.' }
  ]},
  { title: 'Built-in and library functions', summary: 'Library functions are ready-made. Include the right header, then call them.', sections: [
    { type: 'table', headers: ['Function', 'Header', 'What it does', 'Example'], rows: [
      ['sqrt(x)', '<cmath>', 'Square root', 'sqrt(25) gives 5'],
      ['pow(x, y)', '<cmath>', 'x raised to the power y', 'pow(2, 3) gives 8'],
      ['abs(x)', '<cstdlib>', 'Absolute value of an integer', 'abs(-7) gives 7']
    ]},
    { type: 'code', text: `#include <iostream>\n#include <cmath>\nusing namespace std;\n\nint main() {\n    cout << sqrt(16) << endl;    // 4\n    cout << pow(2, 3) << endl;   // 8\n    return 0;\n}` },
    { type: 'output', text: '4\n8' },
    { type: 'callout', title: 'Remember', text: 'Include the header, call the function with its arguments in parentheses, and use the value it returns.' }
  ]},
  { title: 'Writing a user-defined function', summary: 'Three rules are needed to write a function.', sections: [
    { type: 'table', headers: ['Rule', 'Syntax', 'Example'], rows: [
      ['Declaration', 'type function_name();', 'void InputData();'],
      ['Calling', 'function_name();', 'InputData();'],
      ['Definition', 'type function_name() { statements; }', 'void InputData() { cout << "Insert radius: "; cin >> radius; }']
    ]},
    { type: 'code', text: `#include <iostream>
using namespace std;

float radius;

void InputData();            // 1. declaration

int main() {
    InputData();             // 2. calling
    cout << "Radius: " << radius;
    return 0;
}

void InputData() {           // 3. definition
    cout << "Insert radius: ";
    cin >> radius;
}` },
    { type: 'callout', title: 'Note', text: 'UPSI lecture slides use #include <iostream.h> and void main(). Modern C++ compilers expect #include <iostream> and int main(), as used here.' }
  ]},
  { title: 'Types of user-defined functions', summary: 'There are three types.', sections: [
    { type: 'subheading', text: '(i) Without parameter' },
    { type: 'code', text: `#include <iostream>
using namespace std;

float radius, area;
void Input();
void Calculation();
void Output();

int main() {
    Input();
    Calculation();
    Output();
    return 0;
}

void Input()       { cout << "Insert radius: "; cin >> radius; }
void Calculation() { area = 3.142 * radius * radius; }
void Output()      { cout << "The area of the circle is: " << area; }` },
    { type: 'subheading', text: '(ii) Without parameter, with a return statement' },
    { type: 'code', text: `float Calculation() {
    area = 3.142 * radius * radius;
    return area;
}

// In main():
area = Calculation();
cout << "The area of the circle is: " << area;` },
    { type: 'subheading', text: '(iii) With parameter' },
    { type: 'code', text: `void Calculation(float length, float width) {
    area = length * width;
}

// In main():
cin >> length >> width;
Calculation(length, width);
Output();` },
    { type: 'table', headers: ['CLUE', 'Where are the input and output?'], rows: [
      ['(i) Without parameter', 'Input, process and output are each inside a function'],
      ['(ii) Without parameter with return', 'The output is in main()'],
      ['(iii) With parameter', 'The input is in main()']
    ]}
  ]},
  { title: 'Passing parameters by value', summary: 'When you pass an argument by value, the function receives a copy.', sections: [
    { type: 'text', text: 'The call sends a copy of the argument. The parameter is a separate variable inside the function. Changing the parameter does not change the original variable. To get a result back, use return.' },
    { type: 'code', text: `#include <iostream>\nusing namespace std;\n\nvoid addBonus(int score) {\n    score = score + 10;            // changes only the copy\n    cout << "Inside: " << score << endl;\n}\n\nint main() {\n    int score = 50;\n    addBonus(score);\n    cout << "Outside: " << score << endl;\n    return 0;\n}` },
    { type: 'output', text: 'Inside: 60\nOutside: 50' },
    { type: 'subheading', text: 'Send the result back' },
    { type: 'code', text: `int addBonus(int score) { return score + 10; }\n// in main():\nscore = addBonus(score);           // score is now 60` },
    { type: 'callout', title: 'Remember', text: 'By value means a copy. The original stays safe unless you store the returned value.' }
  ]},
  { title: 'Scope of variables', summary: 'Scope describes where a variable can be used.', sections: [
    { type: 'table', headers: ['Scope', 'Declared', 'Valid in'], rows: [
      ['Global variable', 'At top of program, after #include', 'Any function'],
      ['Local variable', 'Inside a function', 'That function only']
    ]},
    { type: 'code', text: `#include <iostream>
using namespace std;

int total = 100;             // global: valid in every function

void show() {
    int bonus = 5;           // local: valid only inside show()
    cout << total + bonus;
}

int main() {
    cout << total;           // OK
    // cout << bonus;        // error: bonus is local to show()
    show();
    return 0;
}` },
    { type: 'callout', title: 'Remember', text: 'Parameters are local to their function. If a local and a global variable share a name, the function uses its own local variable.' }
  ]},
  { title: 'Common mistakes', summary: 'Check the declaration, call and definition whenever a function misbehaves.', sections: [
    { type: 'mistakes', rows: [
      ['Calling before declaring', '✗  int main() { greet(); } void greet() { ... }', '✓  Add void greet(); above main.', 'The compiler must know a function before it is called.'],
      ['Declaration and definition do not match', '✗  void show(int a); then void show(float a) { }', '✓  Use the same type and parameters in both.', 'The declaration and definition must agree exactly.'],
      ['Forgetting return', '✗  int add(int a, int b) { int s = a + b; }', '✓  Add return s;.', 'A non-void function must return a value.'],
      ['Throwing the returned value away', '✗  Calculation();', '✓  area = Calculation();', 'The returned value is lost unless it is stored or printed.'],
      ['Using a local variable elsewhere', '✗  Print bonus in main().', '✓  Declare it in main or make it global.', 'A local variable exists only inside its function.'],
      ['Expecting a by-value parameter to change the original', '✗  void reset(int n) { n = 0; } then expecting the variable in main to become 0', '✓  int reset(int n) { return 0; } and n = reset(n).', 'The function only changed its own copy.']
    ]},
    { type: 'callout', title: 'Warning', text: 'Check declaration, call and definition whenever a function misbehaves.' }
  ]}
];

function highlightedCode(source) {
  const pre = element('pre', 'cm-code cm-code--functions');
  pre.setAttribute('aria-label', 'C++ code example');
  const tokenPattern = /(\/\/[^\n]*|"(?:[^"\\]|\\.)*"|\b(?:int|void|float|return|using|namespace|include)\b|\b[A-Za-z_]\w*(?=\s*\())/g;
  let last = 0;
  for (const match of source.matchAll(tokenPattern)) {
    pre.append(document.createTextNode(source.slice(last, match.index)));
    const span = element('span', match[0].startsWith('//') ? 'cm-code-comment' : /^"/.test(match[0]) ? 'cm-code-string' : /^(int|void|float|return|using|namespace|include)$/.test(match[0]) ? 'cm-code-keyword' : 'cm-code-function', match[0]);
    pre.append(span); last = match.index + match[0].length;
  }
  pre.append(document.createTextNode(source.slice(last)));
  return pre;
}

function functionDiagram() {
  const wrap = element('div', 'cm-function-diagram');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 560 170'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'main function connected to Input, Calculation and Output functions');
  const add = (tag, attrs) => { const node = document.createElementNS(svg.namespaceURI, tag); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value)); svg.append(node); return node; };
  add('path', { d: 'M280 54 V83 M280 83 H90 V108 M280 83 V108 M280 83 H470 V108', fill: 'none', stroke: '#9a7036', 'stroke-width': 4 });
  [['main()', 210, 18, 140, 38], ['Input()', 25, 108, 130, 42], ['Calculation()', 215, 108, 130, 42], ['Output()', 405, 108, 130, 42]].forEach(([label,x,y,w,h]) => {
    add('rect', { x, y, width:w, height:h, rx:9, fill:'#fff4dc', stroke:'#986b3f', 'stroke-width':2 });
    const text = add('text', { x:x+w/2, y:y+h/2+6, 'text-anchor':'middle', fill:'#3b2a1a', 'font-size':16, 'font-family':'Nunito, Arial, sans-serif', 'font-weight':800 }); text.textContent = label;
  });
  wrap.append(svg); return wrap;
}

function renderSection(section) {
  if (section.type === 'text') return element('p', '', section.text);
  if (section.type === 'code') return highlightedCode(section.text);
  if (section.type === 'output') return element('pre', 'cm-code cm-code--output', section.text);
  if (section.type === 'diagram') return functionDiagram();
  if (section.type === 'subheading') return element('h3', 'cm-note-subheading', section.text);
  if (section.type === 'callout') {
    const callout = element('aside', 'cm-note-callout');
    callout.append(element('strong', '', section.title), element('p', '', section.text)); return callout;
  }
  if (section.type === 'table') {
    const wrap = element('div', 'cm-note-table-wrap'); const table = element('table', 'cm-note-table');
    const head = element('thead'); const row = element('tr'); section.headers.forEach(label => row.append(element('th', '', label))); head.append(row); table.append(head);
    const body = element('tbody'); section.rows.forEach(data => { const tr = element('tr'); data.forEach(value => tr.append(element('td', '', value))); body.append(tr); }); table.append(body); wrap.append(table); return wrap;
  }
  if (section.type === 'mistakes') {
    const grid = element('div', 'cm-mistake-grid'); section.rows.forEach(([title,wrong,right,why]) => {
      const card = element('article', 'cm-mistake-card'); card.append(element('h3', '', title), element('p', 'is-wrong', wrong), element('p', 'is-right', right), element('p', 'cm-muted', why)); grid.append(card);
    }); return grid;
  }
  return element('p', '', '');
}

export function drawNotes(scene, screen) {
  const index = Math.max(0, Math.min(PAGES.length - 1, screen === 11 ? (scene.notePageIndex ?? 4) : screen - 7));
  const note = PAGES[index];
  const panel = openPanel(scene, { title: 'Function Notes', subtitle: 'Modular programming and functions · Supporting material', closeLabel: '← Home', onClose: () => scene.show(3) });
  const layout = element('div', 'cm-notes-layout');
  const topics = element('nav', 'cm-note-topics'); topics.setAttribute('aria-label', 'Function note topics');
  PAGES.forEach((item, i) => {
    const topic = panelButton(item.title, () => { scene.notePageIndex = i; scene.show(i < 4 ? 7 + i : 11); }, i === index ? 'primary' : 'secondary');
    if (i === index) topic.setAttribute('aria-current', 'page'); topics.append(topic);
  });
  const content = element('article', 'cm-note-content');
  content.append(element('h2', '', note.title), element('p', 'cm-note-summary', note.summary));
  note.sections.forEach(section => content.append(renderSection(section)));
  layout.append(topics, content); panel.body.append(layout);
  panel.footer.append(
    panelButton('Previous', () => { const page=Math.max(0,index-1); scene.notePageIndex=page; scene.show(page<4?7+page:11); }),
    panelButton('Next', () => { const page=Math.min(PAGES.length-1,index+1); scene.notePageIndex=page; scene.show(page<4?7+page:11); }, 'primary')
  );
  panel.footer.children[0].disabled = index === 0;
  panel.footer.children[1].disabled = index === PAGES.length - 1;
}
