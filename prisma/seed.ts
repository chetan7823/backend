import 'dotenv/config';
import { PrismaClient, QType, TestMode } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  /* ── Subjects ── */
  const physics = await prisma.subject.upsert({
    where: { name: 'Physics' },
    update: {},
    create: { name: 'Physics' },
  });
  const chemistry = await prisma.subject.upsert({
    where: { name: 'Chemistry' },
    update: {},
    create: { name: 'Chemistry' },
  });
  const mathematics = await prisma.subject.upsert({
    where: { name: 'Mathematics' },
    update: {},
    create: { name: 'Mathematics' },
  });
  console.log('✓ Subjects seeded');

  /* ── Topics ── */
  const kinematics = await prisma.topic.upsert({
    where: { id: 'seed-kinematics' },
    update: {},
    create: { id: 'seed-kinematics', subjectId: physics.id, name: 'Kinematics', weightHint: 8 },
  });
  const lawsOfMotion = await prisma.topic.upsert({
    where: { id: 'seed-laws-of-motion' },
    update: {},
    create: { id: 'seed-laws-of-motion', subjectId: physics.id, name: 'Laws of Motion', weightHint: 6 },
  });
  const thermodynamics = await prisma.topic.upsert({
    where: { id: 'seed-thermodynamics' },
    update: {},
    create: { id: 'seed-thermodynamics', subjectId: physics.id, name: 'Thermodynamics', weightHint: 5 },
  });

  const organicChem = await prisma.topic.upsert({
    where: { id: 'seed-organic-chem' },
    update: {},
    create: { id: 'seed-organic-chem', subjectId: chemistry.id, name: 'Organic Chemistry', weightHint: 10 },
  });
  const physicalChem = await prisma.topic.upsert({
    where: { id: 'seed-physical-chem' },
    update: {},
    create: { id: 'seed-physical-chem', subjectId: chemistry.id, name: 'Physical Chemistry', weightHint: 8 },
  });

  const calculus = await prisma.topic.upsert({
    where: { id: 'seed-calculus' },
    update: {},
    create: { id: 'seed-calculus', subjectId: mathematics.id, name: 'Calculus', weightHint: 10 },
  });
  const algebra = await prisma.topic.upsert({
    where: { id: 'seed-algebra' },
    update: {},
    create: { id: 'seed-algebra', subjectId: mathematics.id, name: 'Algebra', weightHint: 7 },
  });
  console.log('✓ Topics seeded');

  /* ── Subtopics ── */
  await prisma.subtopic.upsert({ where: { id: 'seed-uniformmotion' }, update: {}, create: { id: 'seed-uniformmotion', topicId: kinematics.id, name: 'Uniform Motion' } });
  await prisma.subtopic.upsert({ where: { id: 'seed-projectile' },    update: {}, create: { id: 'seed-projectile',    topicId: kinematics.id, name: 'Projectile Motion' } });
  await prisma.subtopic.upsert({ where: { id: 'seed-newtonlaws' },    update: {}, create: { id: 'seed-newtonlaws',    topicId: lawsOfMotion.id, name: "Newton's Three Laws" } });
  await prisma.subtopic.upsert({ where: { id: 'seed-friction' },      update: {}, create: { id: 'seed-friction',      topicId: lawsOfMotion.id, name: 'Friction' } });
  console.log('✓ Subtopics seeded');

  /* ── Anonymous User ── */
  const user = await prisma.user.upsert({
    where: { deviceId: 'seed-device-1' },
    update: {},
    create: { deviceId: 'seed-device-1', type: 'ANONYMOUS' },
  });
  console.log('✓ User seeded');

  /* ── Question Bank ── */
  const bank = await prisma.questionBank.upsert({
    where: { id: 'seed-bank-physics' },
    update: {},
    create: { id: 'seed-bank-physics', name: 'MHT-CET Physics Bank' },
  });
  const chemBank = await prisma.questionBank.upsert({
    where: { id: 'seed-bank-chemistry' },
    update: {},
    create: { id: 'seed-bank-chemistry', name: 'MHT-CET Chemistry Bank' },
  });
  const mathBank = await prisma.questionBank.upsert({
    where: { id: 'seed-bank-math' },
    update: {},
    create: { id: 'seed-bank-math', name: 'MHT-CET Mathematics Bank' },
  });
  console.log('✓ Question Banks seeded');

  /* ── Questions ── */
  const questions = [
    // Physics - Kinematics
    {
      id: 'seed-q1', bankId: bank.id, subjectId: physics.id, topicId: kinematics.id,
      qType: QType.MCQ,
      stem: 'A body is thrown vertically upward with velocity u. The greatest height h to which it will rise is:',
      options: { A: 'u/2g', B: 'u²/2g', C: 'u²/g', D: 'u/g' },
      correctAnswer: { option: 'B' },
      explanation: 'Using v² = u² − 2gh, at max height v=0 → h = u²/2g',
      difficulty: 2, tags: ['kinematics', 'vertical-motion'],
    },
    {
      id: 'seed-q2', bankId: bank.id, subjectId: physics.id, topicId: kinematics.id,
      qType: QType.MCQ,
      stem: 'The SI unit of acceleration is:',
      options: { A: 'm/s', B: 'm/s²', C: 'km/h', D: 'N' },
      correctAnswer: { option: 'B' },
      explanation: 'Acceleration = change in velocity / time = m/s / s = m/s²',
      difficulty: 1, tags: ['units', 'kinematics'],
    },
    // Physics - Laws of Motion
    {
      id: 'seed-q3', bankId: bank.id, subjectId: physics.id, topicId: lawsOfMotion.id,
      qType: QType.MCQ,
      stem: 'Newton\'s first law of motion defines:',
      options: { A: 'Energy', B: 'Work', C: 'Inertia', D: 'Momentum' },
      correctAnswer: { option: 'C' },
      explanation: 'Newton\'s first law is also called the law of inertia.',
      difficulty: 1, tags: ['newton', 'inertia'],
    },
    {
      id: 'seed-q4', bankId: bank.id, subjectId: physics.id, topicId: lawsOfMotion.id,
      qType: QType.MCQ,
      stem: 'A force of 10 N acts on a body of mass 2 kg. The acceleration is:',
      options: { A: '2 m/s²', B: '5 m/s²', C: '10 m/s²', D: '20 m/s²' },
      correctAnswer: { option: 'B' },
      explanation: 'F = ma → a = F/m = 10/2 = 5 m/s²',
      difficulty: 2, tags: ['newton', 'f=ma'],
    },
    {
      id: 'seed-q5', bankId: bank.id, subjectId: physics.id, topicId: lawsOfMotion.id,
      qType: QType.NUMERIC,
      stem: 'A body of mass 5 kg is accelerated at 3 m/s². Find the force in Newtons.',
      options: null,
      correctAnswer: { value: 15 },
      explanation: 'F = ma = 5 × 3 = 15 N',
      difficulty: 2, tags: ['newton', 'numeric'],
    },
    // Chemistry - Organic
    {
      id: 'seed-q6', bankId: chemBank.id, subjectId: chemistry.id, topicId: organicChem.id,
      qType: QType.MCQ,
      stem: 'The IUPAC name of CH₃CHO is:',
      options: { A: 'Methanal', B: 'Ethanal', C: 'Propanal', D: 'Ethanol' },
      correctAnswer: { option: 'B' },
      explanation: 'CH₃CHO has 2 carbons with an aldehyde group → Ethanal',
      difficulty: 2, tags: ['iupac', 'aldehydes'],
    },
    {
      id: 'seed-q7', bankId: chemBank.id, subjectId: chemistry.id, topicId: organicChem.id,
      qType: QType.MCQ,
      stem: 'Which of the following is an electrophile?',
      options: { A: 'NH₃', B: 'BF₃', C: 'H₂O', D: 'CH₃OH' },
      correctAnswer: { option: 'B' },
      explanation: 'BF₃ is electron-deficient and acts as an electrophile.',
      difficulty: 3, tags: ['electrophile', 'organic'],
    },
    // Mathematics - Calculus
    {
      id: 'seed-q8', bankId: mathBank.id, subjectId: mathematics.id, topicId: calculus.id,
      qType: QType.MCQ,
      stem: 'The derivative of sin(x) is:',
      options: { A: '-cos(x)', B: 'cos(x)', C: 'tan(x)', D: '-sin(x)' },
      correctAnswer: { option: 'B' },
      explanation: 'd/dx [sin(x)] = cos(x)',
      difficulty: 1, tags: ['differentiation', 'trigonometry'],
    },
    {
      id: 'seed-q9', bankId: mathBank.id, subjectId: mathematics.id, topicId: calculus.id,
      qType: QType.NUMERIC,
      stem: 'Evaluate: ∫₀¹ 2x dx',
      options: null,
      correctAnswer: { value: 1 },
      explanation: '∫₀¹ 2x dx = [x²]₀¹ = 1 − 0 = 1',
      difficulty: 2, tags: ['integration', 'definite-integral'],
    },
    // Mathematics - Algebra
    {
      id: 'seed-q10', bankId: mathBank.id, subjectId: mathematics.id, topicId: algebra.id,
      qType: QType.MCQ,
      stem: 'The roots of x² − 5x + 6 = 0 are:',
      options: { A: '1, 6', B: '2, 3', C: '-2, -3', D: '1, 5' },
      correctAnswer: { option: 'B' },
      explanation: 'x² − 5x + 6 = (x−2)(x−3) = 0 → x = 2, 3',
      difficulty: 1, tags: ['quadratic', 'roots'],
    },
  ];

  for (const q of questions) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: {},
      create: q,
    });
  }
  console.log(`✓ ${questions.length} Questions seeded`);

  /* ── Test ── */
  const test = await prisma.test.upsert({
    where: { id: 'seed-test-mock1' },
    update: {},
    create: {
      id: 'seed-test-mock1',
      name: 'MHT-CET Full Mock Test 1',
      mode: TestMode.MOCK,
      timeLimitSec: 5400, // 90 min
      negativeMarking: { mcq: -1 },
      config: { numericTolerance: 0 },
    },
  });

  const topicTest = await prisma.test.upsert({
    where: { id: 'seed-test-topic1' },
    update: {},
    create: {
      id: 'seed-test-topic1',
      name: 'Physics: Kinematics & Laws of Motion',
      mode: TestMode.TOPIC,
      timeLimitSec: 1800, // 30 min
      negativeMarking: { mcq: 0 },
      config: { numericTolerance: 0.5 },
    },
  });
  console.log('✓ Tests seeded');

  /* ── Link Questions to Tests ── */
  const mockLinks = questions.map((q, i) => ({
    id: `seed-tq-mock-${i + 1}`,
    testId: test.id,
    questionId: q.id,
    marks: q.qType === 'NUMERIC' ? 2 : 1,
  }));

  const topicLinks = questions
    .filter((q) => q.topicId === kinematics.id || q.topicId === lawsOfMotion.id)
    .map((q, i) => ({
      id: `seed-tq-topic-${i + 1}`,
      testId: topicTest.id,
      questionId: q.id,
      marks: q.qType === 'NUMERIC' ? 2 : 1,
    }));

  for (const link of [...mockLinks, ...topicLinks]) {
    await prisma.testQuestion.upsert({
      where: { id: link.id },
      update: {},
      create: link,
    });
  }
  console.log(`✓ ${mockLinks.length + topicLinks.length} TestQuestion links seeded`);

  console.log('\n🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
