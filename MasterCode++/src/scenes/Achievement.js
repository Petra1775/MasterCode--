export function finishAchievement(defaults) {this.progress.completedAt=this.progress.completedAt||new Date().toISOString();this.progress.gameComplete=true;this.save();this.overlay('Congratulations!','You helped rescue Princess Saadong.');this.homeButton();const elapsed=Math.max(0,Math.floor((new Date(this.progress.completedAt)-new Date(this.progress.startedAt||this.progress.completedAt))/60000));this.text(640,280,'Time: '+Math.floor(elapsed/60)+'h '+(elapsed%60)+'m     XP '+this.progress.xp+'     Coins '+this.progress.coins,21,'#43291f',{align:'center'}).setOrigin(.5);this.drawBadge(480,400,'First Steps',this.progress.completed.includes('room'));this.drawBadge(640,400,'Pointer Adept',this.progress.completed.includes('pakYong'));this.drawBadge(800,400,'Explorer',this.progress.completed.includes('rescue'));this.button(640,570,210,48,'Play Again',()=>{this.progress=defaults();this.save();this.show(12,false);});
}

export function drawBadge(x, y, label, earned) {
    this.ui.add(this.add.circle(x, y, 32, earned ? 0xd7a446 : 0x99958a).setStrokeStyle(3, 0x60462b));
    this.text(x, y - 12, earned ? '★' : '·', 24, '#fff5dc').setOrigin(.5);
    this.text(x, y + 48, label, 14, '#4b2d22', { align: 'center' }).setOrigin(.5);
}
