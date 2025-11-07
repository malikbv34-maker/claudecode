// Matter.js 模块
const { Engine, Render, Runner, World, Bodies, Body, Events, Mouse, MouseConstraint, Constraint } = Matter;

// 游戏状态
let engine, render, runner, world;
let bird, slingshot, slingshotConstraint;
let pigs = [];
let obstacles = [];
let score = 0;
let birdsLeft = 3;
let level = 1;
let birdLaunched = false;
let gameActive = true;

// 画布设置
const canvas = document.getElementById('gameCanvas');
const canvasWidth = canvas.clientWidth;
const canvasHeight = canvas.clientHeight;

// 初始化游戏
function initGame() {
    // 创建引擎
    engine = Engine.create();
    world = engine.world;
    world.gravity.y = 1;

    // 创建渲染器
    render = Render.create({
        canvas: canvas,
        engine: engine,
        options: {
            width: canvasWidth,
            height: canvasHeight,
            wireframes: false,
            background: 'transparent'
        }
    });

    Render.run(render);
    runner = Runner.create();
    Runner.run(runner, engine);

    // 创建地面
    const ground = Bodies.rectangle(canvasWidth / 2, canvasHeight - 10, canvasWidth, 20, {
        isStatic: true,
        render: {
            fillStyle: '#8B4513'
        }
    });

    World.add(world, ground);

    // 创建关卡
    createLevel(level);

    // 鼠标控制
    setupMouseControl();

    // 碰撞事件
    Events.on(engine, 'collisionStart', handleCollision);

    // 更新循环
    Events.on(engine, 'afterUpdate', updateGame);
}

// 创建关卡
function createLevel(levelNum) {
    // 清除现有对象
    pigs.forEach(pig => World.remove(world, pig));
    obstacles.forEach(obs => World.remove(world, obs));
    pigs = [];
    obstacles = [];

    const startX = canvasWidth * 0.6;
    const groundY = canvasHeight - 30;

    if (levelNum === 1) {
        // 第一关：简单结构
        createStructure1(startX, groundY);
    } else if (levelNum === 2) {
        // 第二关：中等难度
        createStructure2(startX, groundY);
    } else {
        // 第三关及以上：困难
        createStructure3(startX, groundY);
    }

    // 创建小鸟和弹弓
    createBirdAndSlingshot();
}

// 第一关结构
function createStructure1(x, y) {
    // 底部支柱
    const pillar1 = Bodies.rectangle(x - 60, y - 50, 20, 100, {
        render: { fillStyle: '#8B4513' }
    });
    const pillar2 = Bodies.rectangle(x + 60, y - 50, 20, 100, {
        render: { fillStyle: '#8B4513' }
    });

    // 顶部横梁
    const beam = Bodies.rectangle(x, y - 110, 140, 20, {
        render: { fillStyle: '#8B4513' }
    });

    obstacles.push(pillar1, pillar2, beam);
    World.add(world, [pillar1, pillar2, beam]);

    // 猪
    const pig1 = Bodies.circle(x, y - 140, 20, {
        density: 0.004,
        render: { fillStyle: '#90EE90' },
        label: 'pig'
    });
    pigs.push(pig1);
    World.add(world, pig1);
}

// 第二关结构
function createStructure2(x, y) {
    // 创建金字塔结构
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3 - row; col++) {
            const box = Bodies.rectangle(
                x - 40 + col * 40 + row * 20,
                y - 30 - row * 40,
                35,
                35,
                { render: { fillStyle: '#D2691E' } }
            );
            obstacles.push(box);
            World.add(world, box);
        }
    }

    // 两只猪
    const pig1 = Bodies.circle(x - 20, y - 150, 20, {
        density: 0.004,
        render: { fillStyle: '#90EE90' },
        label: 'pig'
    });
    const pig2 = Bodies.circle(x + 20, y - 150, 20, {
        density: 0.004,
        render: { fillStyle: '#90EE90' },
        label: 'pig'
    });
    pigs.push(pig1, pig2);
    World.add(world, [pig1, pig2]);
}

// 第三关结构
function createStructure3(x, y) {
    // 复杂的塔结构
    for (let i = 0; i < 4; i++) {
        const pillar1 = Bodies.rectangle(x - 50, y - 40 - i * 40, 15, 40, {
            render: { fillStyle: '#8B4513' }
        });
        const pillar2 = Bodies.rectangle(x + 50, y - 40 - i * 40, 15, 40, {
            render: { fillStyle: '#8B4513' }
        });
        const beam = Bodies.rectangle(x, y - 60 - i * 40, 100, 15, {
            render: { fillStyle: '#D2691E' }
        });
        obstacles.push(pillar1, pillar2, beam);
        World.add(world, [pillar1, pillar2, beam]);
    }

    // 三只猪
    const pig1 = Bodies.circle(x, y - 180, 20, {
        density: 0.004,
        render: { fillStyle: '#90EE90' },
        label: 'pig'
    });
    const pig2 = Bodies.circle(x - 40, y - 100, 20, {
        density: 0.004,
        render: { fillStyle: '#90EE90' },
        label: 'pig'
    });
    const pig3 = Bodies.circle(x + 40, y - 100, 20, {
        density: 0.004,
        render: { fillStyle: '#90EE90' },
        label: 'pig'
    });
    pigs.push(pig1, pig2, pig3);
    World.add(world, [pig1, pig2, pig3]);
}

// 创建小鸟和弹弓
function createBirdAndSlingshot() {
    const slingshotX = canvasWidth * 0.15;
    const slingshotY = canvasHeight - 80;

    // 移除旧的小鸟和约束
    if (bird) World.remove(world, bird);
    if (slingshotConstraint) World.remove(world, slingshotConstraint);

    // 弹弓支点
    slingshot = { x: slingshotX, y: slingshotY };

    // 创建小鸟
    bird = Bodies.circle(slingshotX, slingshotY, 20, {
        density: 0.004,
        restitution: 0.8,
        render: {
            fillStyle: '#FF4444'
        },
        label: 'bird'
    });

    World.add(world, bird);

    // 创建弹弓约束
    slingshotConstraint = Constraint.create({
        pointA: slingshot,
        bodyB: bird,
        stiffness: 0.05,
        length: 0,
        render: {
            strokeStyle: '#8B4513',
            lineWidth: 3
        }
    });

    World.add(world, slingshotConstraint);
    birdLaunched = false;
}

// 设置鼠标控制
function setupMouseControl() {
    const mouse = Mouse.create(render.canvas);
    const mouseConstraint = MouseConstraint.create(engine, {
        mouse: mouse,
        constraint: {
            stiffness: 0.2,
            render: { visible: false }
        }
    });

    World.add(world, mouseConstraint);
    render.mouse = mouse;

    // 鼠标释放事件
    Events.on(mouseConstraint, 'enddrag', function(e) {
        if (e.body === bird && !birdLaunched) {
            setTimeout(() => {
                World.remove(world, slingshotConstraint);
                birdLaunched = true;
            }, 100);
        }
    });
}

// 碰撞处理
function handleCollision(event) {
    const pairs = event.pairs;

    pairs.forEach(pair => {
        const { bodyA, bodyB } = pair;

        // 检查是否有猪被击中
        if (bodyA.label === 'pig' || bodyB.label === 'pig') {
            const pig = bodyA.label === 'pig' ? bodyA : bodyB;
            const other = bodyA.label === 'pig' ? bodyB : bodyA;

            // 计算碰撞强度
            const velocity = Math.sqrt(
                Math.pow(other.velocity.x, 2) + Math.pow(other.velocity.y, 2)
            );

            // 如果碰撞足够强，移除猪
            if (velocity > 3) {
                const index = pigs.indexOf(pig);
                if (index > -1) {
                    pigs.splice(index, 1);
                    World.remove(world, pig);
                    score += 100;
                    updateScore();
                }
            }
        }
    });
}

// 游戏更新
function updateGame() {
    if (!gameActive) return;

    // 检查小鸟是否停止移动
    if (birdLaunched && bird) {
        const velocity = Math.sqrt(
            Math.pow(bird.velocity.x, 2) + Math.pow(bird.velocity.y, 2)
        );

        // 小鸟停止或飞出屏幕
        if (velocity < 0.5 || bird.position.x > canvasWidth || bird.position.y > canvasHeight) {
            setTimeout(() => {
                if (pigs.length === 0) {
                    // 关卡完成
                    levelComplete();
                } else if (birdsLeft > 0) {
                    // 使用下一只鸟
                    birdsLeft--;
                    updateBirdsLeft();
                    createBirdAndSlingshot();
                } else {
                    // 游戏失败
                    gameOver(false);
                }
            }, 1000);
        }
    }
}

// 更新得分
function updateScore() {
    document.getElementById('score').textContent = score;
}

// 更新剩余小鸟
function updateBirdsLeft() {
    document.getElementById('birds-left').textContent = birdsLeft;
}

// 关卡完成
function levelComplete() {
    score += birdsLeft * 50; // 剩余小鸟奖励
    updateScore();
    gameActive = false;

    if (level < 3) {
        document.getElementById('nextLevelBtn').style.display = 'block';
    } else {
        gameOver(true);
    }
}

// 游戏结束
function gameOver(won) {
    gameActive = false;
    const modal = document.getElementById('gameOver');
    const title = document.getElementById('gameOverTitle');
    const message = document.getElementById('gameOverMessage');
    const finalScore = document.getElementById('finalScore');

    if (won) {
        title.textContent = '🎉 恭喜通关！';
        message.textContent = '你已经完成所有关卡！';
        title.style.color = '#4CAF50';
    } else {
        title.textContent = '😢 游戏结束';
        message.textContent = '所有小鸟都用完了！';
        title.style.color = '#FF4444';
    }

    finalScore.textContent = `最终得分: ${score}`;
    modal.style.display = 'flex';
}

// 重置游戏
function resetGame() {
    score = 0;
    birdsLeft = 3;
    level = 1;
    gameActive = true;
    birdLaunched = false;

    updateScore();
    updateBirdsLeft();

    // 清理世界
    World.clear(world, false);
    Engine.clear(engine);

    // 重新初始化
    initGame();

    // 隐藏模态框和按钮
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('nextLevelBtn').style.display = 'none';
}

// 下一关
function nextLevel() {
    level++;
    birdsLeft = 3;
    gameActive = true;
    birdLaunched = false;

    updateBirdsLeft();
    createLevel(level);

    document.getElementById('nextLevelBtn').style.display = 'none';
}

// 事件监听
document.getElementById('resetBtn').addEventListener('click', resetGame);
document.getElementById('restartBtn').addEventListener('click', resetGame);
document.getElementById('nextLevelBtn').addEventListener('click', nextLevel);

// 启动游戏
initGame();
