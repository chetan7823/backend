/* ──────────────────────────────────────────────────
   CSV template strings for bulk-import downloads.
   Each export is { filename, content }.
   ────────────────────────────────────────────────── */

export const TEMPLATES: Record<string, { filename: string; content: string }> = {
  'subjects-topics': {
    filename: 'subjects-topics-template.csv',
    content: [
      'subject_name,topic_name,subtopic_name,weight_hint',
      'Physics,Kinematics,,8',
      'Physics,Laws of Motion,Friction,6',
      'Chemistry,Atomic Structure,Quantum Numbers,',
      'Mathematics,Calculus,,10',
    ].join('\n'),
  },

  'questions': {
    filename: 'questions-template.csv',
    content: [
      'bank_name,subject_name,topic_name,subtopic_name,qtype,stem,options_json,correct_answer_json,explanation,difficulty,tags',
      'Physics Bank,Physics,Kinematics,,MCQ,"A car accelerates at 3 m/s² for 5 s from rest. Find v.","{""A"":""10 m/s"",""B"":""12 m/s"",""C"":""15 m/s"",""D"":""18 m/s""}","{""option"":""C""}","v = u + at = 0 + 3×5 = 15 m/s",2,"kinematics|formula"',
      'Physics Bank,Physics,Kinematics,,NUMERIC,"u=5 m/s, a=2 m/s², t=4 s. Find displacement s in metres.",,"{""value"":36}","s = ut + ½at² = 20 + 16 = 36",2,"calculation"',
    ].join('\n'),
  },

  'tests': {
    filename: 'tests-template.csv',
    content: [
      'external_id,name,mode,time_limit_sec,negative_marking_json,config_json,visibility,scheduled_at',
      'T001,Physics Mini Mock,TOPIC,900,"{""mcq"":-0.25}","{""numericTolerance"":0}",PUBLIC,',
      'T002,Full MHT-CET Mock 1,MOCK,5400,"{""mcq"":-1}","{""numericTolerance"":0.5}",PUBLIC,',
    ].join('\n'),
  },

  'test-questions': {
    filename: 'test-questions-template.csv',
    content: [
      'test_external_id,question_id,marks',
      'T001,<<PASTE_QUESTION_UUID>>,1',
      'T001,<<PASTE_QUESTION_UUID>>,2',
    ].join('\n'),
  },

  'question-banks': {
    filename: 'question-banks-template.csv',
    content: [
      'name',
      'Physics Bank',
      'Chemistry Bank',
      'Mathematics Bank',
    ].join('\n'),
  },
};
