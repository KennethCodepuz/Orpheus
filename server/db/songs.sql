INSERT INTO songs (title, artist, filename)
VALUES
   ('Grow As We Go', 'Ben Platt', 'Ben_Platt_Grow_As_We_Go.mp3'),
   ('Evermore', 'Dan Stevens', 'Dan_Stevens_Evermore.mp3'),
   ('Do I Wanna Know', 'Hozier', 'Hozier_Do_I_Wanna_Know.mp3'),
   ('I See The Light', 'Mandy Moore, Zachary Levi', 'Mandy_Moore_Zachary_Levi_I_See_the_Light.mp3'),
   ('A Whole New World', 'Mena Massoud, Naomi Scott', 'Mena_Massoud_Naomi_Scott_A_Whole_New_World.mp3')
ON CONFLICT (filename) DO NOTHING;
