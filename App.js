import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, Pressable, StyleSheet, StatusBar, Alert, Animated, Easing } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import * as Notifications from 'expo-notifications';

const COLORS = { bg:'#080B16', panel:'#12182A', panel2:'#19223A', blue:'#54B8FF', purple:'#9C7BFF', white:'#F4F6FF', muted:'#9AA6C3', green:'#56D6A2', line:'#26314D' };
const PLANS = {
  Biceps: [['Arm circles','60 sec'],['Standing curls (no weights)','60 sec'],['Isometric biceps squeeze','60 sec'],['Self-resisted biceps curl','60 sec'],['Hammer curls (no weights)','60 sec'],['Palm-up curl hold','60 sec'],['Slow curl pulses','60 sec'],['Biceps squeeze hold','60 sec']],
  Triceps: [['Arm extensions','60 sec'],['Wall push-ups','60 sec'],['Overhead reach and extend','60 sec'],['Knee triceps push-up','60 sec'],['Triceps kickbacks (no weights)','60 sec'],['Wall triceps press','60 sec'],['Arm pulses','60 sec'],['Close-grip wall push-ups','60 sec']],
  'Belly / Core': [['Standing knee drives','60 sec'],['Dead bug','60 sec'],['Forearm plank','60 sec'],['Bird dog','60 sec'],['Standing oblique crunches','60 sec'],['Heel taps','60 sec'],['Knee-to-chest crunch','60 sec'],['Seated knee tucks','60 sec']],
  Legs: [['Bodyweight squats','60 sec'],['Reverse lunges','60 sec'],['Glute bridges','60 sec'],['Calf raises','60 sec'],['Wall sit','60 sec'],['Side lunges','60 sec'],['Standing leg raises','60 sec'],['Squat hold','60 sec']],
  Chest: [['Wall push-ups','60 sec'],['Incline push-ups','60 sec'],['Knee push-ups','60 sec'],['Wide arm press (isometric)','60 sec'],['Wall press hold','60 sec'],['Incline push-up hold','60 sec'],['Chest squeeze','60 sec'],['Slow wall push-ups','60 sec']],
  'Full Body': [['Squats','60 sec'],['Incline push-ups','60 sec'],['Mountain climbers (slow)','60 sec'],['Glute bridge','60 sec'],['Alternating reverse lunges','60 sec'],['Standing cross-body crunch','60 sec'],['Bird dog','60 sec'],['Squat to calf raise','60 sec']]
};

const HOW_TO = {
  'Arm extensions': ['Stand tall with feet hip-width apart.','Raise both arms overhead, elbows pointing forward.','Bend elbows to lower hands behind your head, then straighten slowly.','Keep elbows close to your ears; breathe out as you straighten.'],
  'Wall push-ups': ['Face a wall and place palms at chest height, slightly wider than shoulders.','Step back until your body forms a straight line.','Bend elbows to bring chest toward the wall.','Push away smoothly; keep your body straight and breathe out as you push.'],
  'Overhead reach and extend': ['Stand tall and lift both hands overhead.','Bend elbows so hands move behind your head.','Extend arms upward without arching your lower back.','Move slowly and keep ribs down.'],
  'Knee triceps push-up': ['Start on hands and knees; hands just wider than shoulders.','Keep a straight line from shoulders to knees.','Bend elbows close to your sides and lower chest.','Push the floor away; exhale as you rise.'],
  'Triceps kickbacks (no weights)': ['Hinge forward slightly with a flat back and elbows tucked by your ribs.','Straighten both arms behind you.','Pause, then bend elbows slowly.','Do not swing your arms or round your back.'],
  'Wall triceps press': ['Stand facing a wall; place hands close together at chest height.','Keep elbows pointing down and body straight.','Bend elbows to bring forehead gently toward the wall.','Press back; exhale as arms straighten.'],
  'Arm pulses': ['Stand tall and extend arms out to the sides at shoulder height.','Make small controlled up-and-down pulses.','Keep shoulders relaxed and wrists straight.','Stop if you feel shoulder pain.'],
  'Close-grip wall push-ups': ['Place hands on a wall close together at chest height.','Keep elbows close to your ribs as you bend them.','Bring chest toward the wall without dropping your hips.','Push away and breathe out.'],
  'Bodyweight squats': ['Stand with feet about shoulder-width apart; toes slightly out.','Send hips back and bend knees as if sitting in a chair.','Keep heels down and chest lifted.','Press through whole foot to stand; breathe out on the way up.'],
  'Squats': ['Stand with feet shoulder-width apart.','Sit hips back and bend knees, keeping heels grounded.','Lower only as far as comfortable.','Stand tall and exhale; keep knees tracking over toes.'],
  'Reverse lunges': ['Stand tall with hands on hips or by your sides.','Step one foot backward and lower both knees gently.','Keep front knee above the ankle and torso upright.','Push through the front foot to return; alternate sides.'],
  'Alternating reverse lunges': ['Stand tall with feet hip-width apart.','Step one leg back and lower under control.','Push through the front foot to stand.','Switch legs each repetition; hold a wall for balance if needed.'],
  'Glute bridges': ['Lie on your back, knees bent and feet flat hip-width apart.','Brace your abdomen and press through your heels.','Lift hips until shoulders, hips and knees form a line.','Squeeze glutes, then lower slowly; do not over-arch your back.'],
  'Glute bridge': ['Lie on your back with knees bent and feet flat.','Press heels into the floor and lift hips.','Pause with glutes gently squeezed.','Lower slowly without letting knees fall inward.'],
  'Calf raises': ['Stand behind a sturdy chair or near a wall for balance.','Rise onto the balls of both feet.','Pause at the top.','Lower heels slowly; avoid rocking your ankles.'],
  'Wall sit': ['Stand with your back against a wall and feet a step forward.','Slide down only to a comfortable knee bend.','Keep knees above ankles and back against the wall.','Hold while breathing steadily; slide up if uncomfortable.'],
  'Side lunges': ['Stand with feet wide and toes facing mostly forward.','Bend one knee and send hips back toward that side.','Keep the other leg long and both feet flat.','Push through the bent leg to return; switch sides.'],
  'Standing leg raises': ['Stand tall and hold a chair or wall lightly.','Lift one leg out to the side without leaning your torso.','Pause briefly, then lower with control.','Keep toes facing forward and switch sides.'],
  'Squat hold': ['Stand with feet shoulder-width apart.','Lower into a comfortable squat position.','Keep chest lifted, heels down and knees aligned with toes.','Hold while breathing; rise if your form changes or you feel pain.'],
  'Standing knee drives': ['Stand tall with hands near your sides.','Lift one knee toward hip height while drawing opposite arm forward.','Lower softly and alternate sides.','Keep torso upright and breathe naturally.'],
  'Dead bug': ['Lie on your back with arms pointing up and knees bent over hips.','Gently brace your abdomen and keep lower back steady.','Slowly extend opposite arm and leg toward the floor.','Return and alternate sides; shorten the reach if your back arches.'],
  'Forearm plank': ['Place forearms on the floor with elbows under shoulders.','Step feet back; keep head, hips and heels in one line.','Brace your abdomen and squeeze glutes gently.','Breathe steadily; drop knees if needed.'],
  'Bird dog': ['Start on hands and knees with hands under shoulders.','Extend one arm and the opposite leg without twisting hips.','Pause, then return slowly.','Alternate sides; keep your back level.'],
  'Standing oblique crunches': ['Stand tall with feet hip-width apart and hands lightly behind head.','Lift one knee out to the side as you bring that elbow down.','Return upright with control.','Alternate sides; avoid pulling your neck.'],
  'Heel taps': ['Lie on your back with knees bent and feet flat.','Lift shoulders slightly and reach one hand toward the same-side heel.','Return to centre and reach the other side.','Keep neck relaxed and move from your ribs, not your neck.'],
  'Knee-to-chest crunch': ['Lie on your back with knees bent.','Bring one knee gently toward your chest as shoulders curl slightly.','Return slowly and alternate legs.','Keep chin gently tucked; do not pull your head.'],
  'Seated knee tucks': ['Sit near the front of a sturdy chair, hands holding the sides.','Lean back slightly with chest lifted.','Bring knees toward your chest, then extend feet forward.','Move slowly; keep your back comfortable.'],
  'Wall push-ups': ['Face a wall and place palms at chest height.','Step back and keep body straight.','Bend elbows to bring chest toward wall.','Push away smoothly and exhale.'],
  'Incline push-ups': ['Place hands on a stable counter or sturdy table edge.','Walk feet back so body forms a straight line.','Bend elbows and lower chest toward the edge.','Push back up; use a surface that cannot move.'],
  'Knee push-ups': ['Start on hands and knees, hands slightly wider than shoulders.','Keep a straight line from head to knees.','Bend elbows and lower chest toward the floor.','Push up while exhaling; keep elbows at a comfortable angle.'],
  'Wide arm press (isometric)': ['Stand tall and bring palms together in front of your chest.','Press palms firmly together without raising shoulders.','Hold while breathing normally.','Relax slowly; do not hold your breath.'],
  'Wall press hold': ['Stand facing a wall with palms flat at chest height.','Lean gently into the wall with arms nearly straight.','Press palms into the wall and brace your chest.','Hold and breathe steadily; avoid locking elbows.'],
  'Incline push-up hold': ['Place hands on a stable counter or table edge.','Walk feet back and keep body straight.','Lower halfway and hold without shrugging shoulders.','Breathe steadily, then push back up.'],
  'Chest squeeze': ['Stand or sit tall with elbows bent and palms together.','Press palms together firmly in front of your chest.','Hold for a few seconds while breathing.','Release slowly and keep shoulders relaxed.'],
  'Slow wall push-ups': ['Place palms on a wall at chest height.','Take three seconds to bend elbows and approach the wall.','Pause briefly without touching hard.','Push away smoothly; keep hips and shoulders aligned.'],
  'Mountain climbers (slow)': ['Start in a high plank with hands under shoulders.','Bring one knee toward your chest.','Return that foot and bring the other knee forward.','Move slowly without bouncing hips; use an elevated sturdy surface if needed.'],
  'Standing cross-body crunch': ['Stand tall with hands lightly beside your head.','Lift one knee toward the opposite elbow.','Return to standing and switch sides.','Rotate gently through your torso; do not pull your neck.'],
  'Squat to calf raise': ['Stand with feet shoulder-width apart.','Perform a comfortable bodyweight squat.','Stand up and rise onto the balls of your feet.','Lower heels slowly and repeat with control.'],
  'Arm circles': ['Stand tall and extend arms out to the sides.','Make small circles forward, then backward.','Keep shoulders down and neck relaxed.','Use a comfortable range without pain.'],
  'Standing curls (no weights)': ['Stand with elbows tucked against your sides and palms facing forward.','Bend elbows to bring hands toward shoulders.','Squeeze upper arms gently, then lower slowly.','Keep elbows still; do not swing.'],
  'Isometric biceps squeeze': ['Bend elbows to about 90 degrees with palms facing up.','Tense your biceps as if curling a heavy object.','Hold the contraction while breathing normally.','Relax slowly; keep shoulders down.'],
  'Self-resisted biceps curl': ['Stand tall and bend one elbow to 90 degrees, palm facing up.','Place the other hand over the working wrist.','Try to curl upward while the other hand gently resists.','Switch arms halfway; use smooth effort and keep your elbow by your side.'],
  'Hammer curls (no weights)': ['Stand tall with thumbs pointing forward.','Bend elbows and bring hands toward shoulders.','Keep elbows close to your ribs.','Lower slowly without swinging.'],
  'Palm-up curl hold': ['Stand with elbows at your sides and palms facing up.','Bend elbows to about 90 degrees.','Tense biceps and hold while breathing normally.','Relax and lower arms slowly.'],
  'Slow curl pulses': ['Stand with elbows tucked and palms facing forward.','Curl hands halfway toward shoulders.','Make small controlled pulses in that range.','Keep wrists straight and avoid swinging.'],
  'Biceps squeeze hold': ['Bend elbows and bring hands toward shoulders.','Squeeze biceps gently at the top.','Hold while keeping shoulders relaxed.','Lower slowly and breathe normally.']
};
const HOW_TO_FALLBACK = ['Start in a stable, comfortable position.','Move slowly through a small, pain-free range.','Keep your breathing steady and your posture controlled.','Return to the start position and repeat with control.'];
const DAY_CHALLENGE = [
  ['Day 1','Full body','Learn the basic movements'],
  ['Day 2','Legs & glutes','Build lower-body control'],
  ['Day 3','Chest & triceps','Practice safe pushing'],
  ['Day 4','Core & balance','Improve balance and stability'],
  ['Day 5','Biceps','Build arm endurance with self-resistance'],
  ['Day 6','Full body','Repeat with smoother technique'],
  ['Day 7','Your choice','Review progress and celebrate consistency']
];
const SECTIONS = Object.keys(PLANS);
const REMINDER_TIMES = [{label:'6:00 PM',hour:18},{label:'7:00 PM',hour:19},{label:'8:00 PM',hour:20},{label:'9:00 PM',hour:21}];
const secondsFor = s => Number.parseInt(s, 10) || 45;

const localDateKey = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
const challengeSections = ['Full Body','Legs','Chest','Belly / Core','Biceps','Full Body'];
const getDemoKind = name => {
  const n = name.toLowerCase();
  if (n.includes('bird dog')) return 'quadruped';
  if (n.includes('glute bridge')) return 'bridge';
  if (n.includes('seated knee tuck')) return 'seated';
  if (n.includes('dead bug') || n.includes('heel tap') || n.includes('knee-to-chest')) return 'supine';
  if (n.includes('mountain climber')) return 'mountain';
  if (n.includes('plank')) return 'plank';
  if (n.includes('wall push') || n.includes('wall triceps press') || n.includes('wall press')) return 'wall';
  if (n.includes('push-up') || n.includes('push up')) return 'pushup';
  if (n.includes('squat')) return 'squat';
  if (n.includes('lunge')) return 'lunge';
  if (n.includes('calf raise')) return 'calf';
  if (n.includes('standing leg raise')) return 'leg-raise';
  if (n.includes('wall sit')) return 'hold';
  if (n.includes('knee drive') || n.includes('cross-body') || n.includes('oblique')) return 'knee';
  if (n.includes('arm circle') || n.includes('arm pulses')) return 'arms-wide';
  if (n.includes('overhead') || n.includes('extension')) return 'overhead';
  if (n.includes('curl') || n.includes('biceps')) return 'curl';
  if (n.includes('kickback')) return 'kickback';
  if (n.includes('press') || n.includes('chest squeeze')) return 'press';
  return 'standing';
};
function ExerciseAnimation({ name, phase }) {
  const kind = getDemoKind(name);
  const motion = (a,b) => phase.interpolate({inputRange:[0,1],outputRange:[a,b]});
  const floorStyle = {position:'absolute',left:18,right:18,bottom:13,height:2,backgroundColor:'#34415F',borderRadius:2};
  const limb = (width,height,color,style,transform) => <Animated.View style={[{position:'absolute',width,height,borderRadius:8,backgroundColor:color},style,transform?{transform}:null]}/>;
  if (kind === 'pushup' || kind === 'mountain') return <View style={s.animCanvas}>
    <View style={floorStyle}/>
    <Animated.View style={[s.sideBody,{transform:[{translateY:motion(0,kind==='mountain'?0:10)}]}]}>
      <View style={s.sideHead}/>
      <View style={s.sideTorso}/>
      {limb(12,48,'#F3C58B',{left:38,top:28},[{rotate:motion('8deg','48deg')}])}
      {limb(12,46,'#F3C58B',{left:51,top:29},[{rotate:motion('-8deg','-38deg')}])}
      <View style={s.sideLegs}/>
      {kind==='mountain' && limb(13,55,'#A6B4D1',{right:35,top:22},[{rotate:motion('0deg','-58deg')}])}{name.toLowerCase().includes('knee') && <View style={s.sideKnee}/>}
    </Animated.View>
    <Text style={s.animViewLabel}>SIDE VIEW • REPEAT THE CONTROLLED MOVEMENT</Text>
  </View>;
  if (kind === 'bridge' || kind === 'supine') return <View style={s.animCanvas}>
    <View style={floorStyle}/>
    <Animated.View style={[s.supineBody,{transform:[{translateY:kind==='bridge'?motion(5,-17):motion(0,2)}]}]}>
      <View style={s.supineHead}/>
      <View style={s.supineTorso}/>
      {limb(13,58,'#A6B4D1',{left:113,top:27},[{rotate:kind==='bridge'?motion('42deg','42deg'):motion('42deg','-15deg')}])}
      {limb(13,58,'#A6B4D1',{left:153,top:27},[{rotate:kind==='bridge'?motion('-42deg','-42deg'):motion('-42deg','-80deg')}])}
      {kind==='supine' && limb(10,42,'#F3C58B',{left:34,top:5},[{rotate:motion('-20deg','-65deg')}])}
    </Animated.View>
    <Text style={s.animViewLabel}>SIDE VIEW • KEEP YOUR LOWER BACK CONTROLLED</Text>
  </View>;
  if (kind === 'seated') return <View style={s.animCanvas}>
    <View style={floorStyle}/>
    <View style={s.seatedHead}/>
    <View style={s.seatedTorso}/>
    {limb(13,52,'#A6B4D1',{left:137,top:78},[{rotate:motion('68deg','28deg')}])}
    {limb(13,52,'#A6B4D1',{left:157,top:78},[{rotate:motion('-68deg','-28deg')}])}
    <Text style={s.animViewLabel}>SEATED VIEW • LIFT KNEES TOWARD YOUR CHEST</Text>
  </View>;
  if (kind === 'wall') return <View style={s.animCanvas}>
    <View style={[floorStyle,{right:44}]}/>
    <View style={s.wallLine}/>
    <Animated.View style={[s.wallFigure,{transform:[{translateX:motion(0,8)}]}]}>
      <View style={s.wallHead}/>
      <View style={s.wallTorso}/>
      {limb(11,48,'#F3C58B',{left:35,top:42},[{rotate:motion('68deg','95deg')}])}
      {limb(11,48,'#F3C58B',{left:57,top:42},[{rotate:motion('68deg','95deg')}])}
      <View style={s.wallLegs}/>
    </Animated.View>
    <Text style={s.animViewLabel}>SIDE VIEW • HANDS PRESS INTO A STABLE WALL</Text>
  </View>;
  if (kind === 'plank') return <View style={s.animCanvas}>
    <View style={floorStyle}/>
    <View style={s.plankFigure}>
      <View style={s.sideHead}/>
      <View style={[s.sideTorso,{left:10,top:6,width:130}]}/>
      <View style={[s.sideLegs,{right:0,top:8,width:95}]}/>
      <View style={[s.plankForearm,{left:34,top:35}]}/>
      <View style={[s.plankForearm,{left:50,top:35}]}/>
    </View>
    <Text style={s.animViewLabel}>SIDE VIEW • KEEP HEAD, HIPS AND HEELS ALIGNED</Text>
  </View>;
  if (kind === 'quadruped') return <View style={s.animCanvas}>
    <View style={floorStyle}/>
    <View style={s.quadHead}/>
    <View style={s.quadTorso}/>
    {limb(12,54,'#F3C58B',{left:75,top:70},[{rotate:motion('18deg','-34deg')}])}
    {limb(12,54,'#F3C58B',{right:72,top:70},[{rotate:motion('-18deg','24deg')}])}
    {limb(12,62,'#A6B4D1',{left:113,top:70},[{rotate:motion('5deg','48deg')}])}
    {limb(12,62,'#A6B4D1',{right:112,top:70},[{rotate:motion('-5deg','-40deg')}])}
    <Text style={s.animViewLabel}>SIDE VIEW • REACH OPPOSITE ARM AND LEG</Text>
  </View>;
  const squat = kind==='squat';
  const lunge = kind==='lunge';
  const knee = kind==='knee';
  const armsWide = kind==='arms-wide';
  const overhead = kind==='overhead';
  const curl = kind==='curl';
  const kickback = kind==='kickback';
  const press = kind==='press';
  const calf = kind==='calf';
  const legRaise = kind==='leg-raise';
  const hold = kind==='hold';
  const bodyY = squat || lunge ? motion(0,12) : hold ? motion(7,7) : calf ? motion(0,-10) : knee ? motion(0,3) : motion(0,0);
  const bodyTilt = kickback ? motion('0deg','22deg') : press ? motion('0deg','-8deg') : lunge ? motion('0deg','4deg') : motion('0deg','0deg');
  const armUpperL = armsWide ? motion('-85deg','-90deg') : overhead ? motion('-20deg','-145deg') : press ? motion('-55deg','-35deg') : kickback ? motion('0deg','-78deg') : knee ? motion('-15deg','-35deg') : motion('-5deg','-5deg');
  const armUpperR = armsWide ? motion('85deg','90deg') : overhead ? motion('20deg','145deg') : press ? motion('55deg','35deg') : kickback ? motion('0deg','78deg') : knee ? motion('15deg','35deg') : motion('5deg','5deg');
  const elbowL = curl ? motion('0deg','-105deg') : overhead ? motion('75deg','0deg') : kickback ? motion('-90deg','0deg') : armsWide ? motion('0deg','0deg') : motion('0deg','0deg');
  const elbowR = curl ? motion('0deg','105deg') : overhead ? motion('-75deg','0deg') : kickback ? motion('90deg','0deg') : armsWide ? motion('0deg','0deg') : motion('0deg','0deg');
  const thighL = squat || hold ? motion('-8deg','-26deg') : lunge ? motion('-5deg','-28deg') : knee ? motion('-5deg','-68deg') : legRaise ? motion('-5deg','-45deg') : motion('-5deg','-5deg');
  const thighR = squat || hold ? motion('8deg','26deg') : lunge ? motion('5deg','28deg') : calf ? motion('5deg','5deg') : motion('5deg','5deg');
  const kneeL = squat || hold ? motion('0deg','58deg') : lunge ? motion('0deg','50deg') : knee || legRaise ? motion('5deg','42deg') : motion('0deg','0deg');
  const kneeR = squat || hold ? motion('0deg','-58deg') : lunge ? motion('0deg','-25deg') : motion('0deg','0deg');
  const joint = (side, top, upperAngle, lowerAngle, color, upperHeight, lowerHeight) => (
    <View style={{position:'absolute',left:side,top,width:0,height:0}}>
      <Animated.View style={{position:'absolute',left:-6,top:0,width:12,height:upperHeight,borderRadius:7,backgroundColor:color,transformOrigin:'top center',transform:[{rotate:upperAngle}]}}>
        <Animated.View style={{position:'absolute',left:0,top:upperHeight-5,width:12,height:lowerHeight,borderRadius:7,backgroundColor:color,transformOrigin:'top center',transform:[{rotate:lowerAngle}]}}/>
      </Animated.View>
    </View>
  );
  return <View style={s.animCanvas}>
    <View style={floorStyle}/>
    <Animated.View style={[s.standingFigure,{transform:[{translateY:bodyY}]}]}>
      <View style={s.standHead}/>
      <Animated.View style={[s.standTorso,{transform:[{rotate:bodyTilt}]}]}/>
      {joint(25,34,armUpperL,elbowL,'#F3C58B',29,28)}
      {joint(59,34,armUpperR,elbowR,'#F3C58B',29,28)}
      {joint(34,77,thighL,kneeL,'#A6B4D1',31,32)}
      {joint(50,77,thighR,kneeR,'#A6B4D1',31,32)}
    </Animated.View>
    <Text style={s.animViewLabel}>FRONT VIEW • WATCH THE JOINTS, THEN COPY SLOWLY</Text>
  </View>;
}

export default function App() {
  const [section, setSection] = useState('Full Body');
  const [screen, setScreen] = useState('home');
  const [gender, setGender] = useState('Male');
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(45);
  const [running, setRunning] = useState(false);
  const [rest, setRest] = useState(false);
  const [history, setHistory] = useState([]);
  const [done, setDone] = useState(0);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(19);
  const [reminderBusy, setReminderBusy] = useState(false);
  const demoPhase = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    if (screen !== 'workout' || rest) { demoPhase.stopAnimation(); demoPhase.setValue(0); return; }
    demoPhase.setValue(0);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(demoPhase,{toValue:1,duration:1100,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),
      Animated.timing(demoPhase,{toValue:0,duration:1100,easing:Easing.inOut(Easing.ease),useNativeDriver:true})
    ]));
    loop.start();
    return () => loop.stop();
  }, [screen, rest, index, section]);
  const exercises = useMemo(() => PLANS[section], [section]);
  const current = exercises[index] || exercises[0];
  const todayKey = localDateKey(new Date());
  const challengeHistory = history.filter(h => Number.isInteger(h.challengeDay) && h.challengeDay >= 1 && h.challengeDay <= 7);
  const completedDateKeys = [...new Set(challengeHistory.map(h => h.dateKey || h.date).filter(Boolean))];
  const todayHistory = challengeHistory.find(h => h.dateKey === todayKey);
  const challengeDayIndex = todayHistory?.challengeDay ? todayHistory.challengeDay - 1 : Math.min(6, completedDateKeys.length);
  const challengeDay = DAY_CHALLENGE[challengeDayIndex] || DAY_CHALLENGE[6];
  const challengeTargetSection = challengeDayIndex === 6 ? section : challengeSections[challengeDayIndex];

  useEffect(() => {
    AsyncStorage.getItem('fit10_history').then(value => {
      if (!value) return;
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) setHistory(parsed);
    }).catch(() => {});
    AsyncStorage.getItem('fit10_reminder').then(value => {
      if (!value) return;
      const saved = JSON.parse(value);
      if (saved && typeof saved === 'object') {
        setReminderEnabled(!!saved.enabled);
        const allowedHour = REMINDER_TIMES.some(item => item.hour === saved.hour);
        setReminderHour(allowedHour ? saved.hour : 19);
      }
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!running || screen !== 'workout') return;
    const id = setInterval(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [running, screen]);

  useEffect(() => {
    if (!running || screen !== 'workout' || remaining !== 0) return;
    const id = setTimeout(() => advanceAutomatically(), 180);
    return () => clearTimeout(id);
  }, [remaining, running, screen, rest, index, section, done, history]);
  const cancelPULSE10Reminders = async () => {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const own = scheduled.filter(item => String(item.content?.title || '').startsWith('PULSE10 •'));
    await Promise.all(own.map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));
  };

  const updateReminder = async (enabled, hour = reminderHour) => {
    setReminderBusy(true);
    try {
      await Notifications.setNotificationChannelAsync('workout-reminders', {
        name: 'Workout reminders', importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250], lightColor: '#54B8FF'
      });
      if (enabled) {
        const permission = await Notifications.requestPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Notifications are off', 'Allow notifications for PULSE10 in your phone settings, then try again.');
          setReminderEnabled(false);
          await AsyncStorage.setItem('fit10_reminder', JSON.stringify({enabled:false,hour}));
          return;
        }
        await cancelPULSE10Reminders();
        await Notifications.scheduleNotificationAsync({
          content: { title: 'PULSE10 • Time to move', body: 'Your 10-minute evening workout is ready. Show up for yourself today.', sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: 'workout-reminders' }
        });
      } else {
        await cancelPULSE10Reminders();
      }
      setReminderEnabled(enabled);
      setReminderHour(hour);
      await AsyncStorage.setItem('fit10_reminder', JSON.stringify({enabled,hour}));
      Alert.alert(enabled ? 'Reminder enabled' : 'Reminder turned off', enabled ? 'PULSE10 will remind you every evening at ' + REMINDER_TIMES.find(t=>t.hour===hour).label + '.' : 'Your daily workout reminder has been cancelled.');
    } catch (e) {
      Alert.alert('Could not update reminder', 'Please check notification permission in Android settings and try again.');
    } finally { setReminderBusy(false); }
  };
  const speak = text => Speech.speak(text, { language:'en-IN', rate:0.92 });
  const startWorkoutFor = targetSection => { const chosen = PLANS[targetSection] ? targetSection : section; setSection(chosen); setIndex(0); setDone(0); setRest(false); setRemaining(secondsFor(PLANS[chosen][0][1])); setScreen('workout'); setRunning(false); };
  const startWorkout = () => startWorkoutFor(section);
  const startChallenge = () => startWorkoutFor(challengeTargetSection);
  const completeWorkout = completedMoves => {
    setRunning(false);
    if (completedMoves > 0) {
      const estimatedSeconds = completedMoves * 60 + completedMoves * 15;
      const now = new Date();
      const today = now.toLocaleDateString();
      const dateKey = localDateKey(now);
      const challengeHistory = history.filter(h => Number.isInteger(h.challengeDay) && h.challengeDay >= 1 && h.challengeDay <= 7);
      const alreadyLoggedToday = challengeHistory.find(h => h.dateKey === dateKey);
      const uniqueDaysBeforeToday = new Set(challengeHistory.map(h => h.dateKey || h.date).filter(Boolean)).size - (alreadyLoggedToday ? 1 : 0);
      const loggedChallengeDay = completedMoves === exercises.length
        ? (alreadyLoggedToday?.challengeDay || Math.min(7, uniqueDaysBeforeToday + 1))
        : null;
      const entry = {
        date: today,
        dateKey,
        section,
        challengeDay: loggedChallengeDay,
        moves: completedMoves,
        seconds: estimatedSeconds,
        minutes: Math.max(1, Math.round(estimatedSeconds / 60))
      };
      const updated = [entry, ...history].slice(0, 30);
      setHistory(updated);
      AsyncStorage.setItem('fit10_history', JSON.stringify(updated)).catch(() => {});
    }
    setScreen('complete');
    speak(completedMoves > 0 ? 'Great work. Your workout is complete.' : 'Workout ended.');
  };

  const advanceAutomatically = () => {
    if (rest) {
      if (index < exercises.length - 1) {
        const nextIndex = index + 1;
        setIndex(nextIndex);
        setRest(false);
        setRemaining(secondsFor(exercises[nextIndex][1]));
        setRunning(true);
        speak(exercises[nextIndex][0] + '. Start now.');
      } else {
        completeWorkout(done);
      }
      return;
    }
    const completedMoves = done + 1;
    setDone(completedMoves);
    setRest(true);
    setRemaining(15);
    setRunning(true);
    speak(index >= exercises.length - 1 ? 'Workout complete. Cool down and breathe for 15 seconds.' : 'Movement complete. Rest for 15 seconds.');
  };

  const next = () => {
    setRunning(false);
    if (rest) {
      if (index < exercises.length - 1) {
        const nextIndex = index + 1;
        setIndex(nextIndex);
        setRest(false);
        setRemaining(secondsFor(exercises[nextIndex][1]));
      } else {
        completeWorkout(done);
      }
      return;
    }
    if (index >= exercises.length - 1) {
      Alert.alert('Finish workout?', 'You completed ' + done + ' of ' + exercises.length + ' movements. Finish and save this session?', [
        { text: 'Keep training', style: 'cancel' },
        { text: 'Finish', onPress: () => completeWorkout(done) }
      ]);
      return;
    }
    setRest(true);
    setRemaining(15);
  };

  const toggleRun = () => {
    setRunning(value => !value);
    if (!running) speak(rest ? 'Rest period started.' : current[0] + '. Start now.');
  };
  const reset = () => {
    setRunning(false);
    setRemaining(rest ? 15 : secondsFor(current[1]));
  };
  const format = n => String(Math.floor(n / 60)).padStart(2,'0') + ':' + String(n % 60).padStart(2,'0');

  return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content" backgroundColor={COLORS.bg}/>
    <View style={s.header}><View><Text style={s.brand}>PULSE<Text style={{color:COLORS.blue}}>10</Text></Text><Text style={s.tag}>YOUR DAILY STRENGTH RITUAL</Text></View><View style={s.avatar}><Text style={{fontSize:20}}>⚡</Text></View></View>
    {screen === 'home' && <ScrollView contentContainerStyle={s.content}>
      <View style={s.hero}><Text style={s.eyebrow}>10 MINUTES • EVENING EDITION</Text><Text style={s.heroTitle}>Build strength. One day at a time.</Text><Text style={s.sub}>A focused bodyweight session. No walking, no equipment required.</Text><View style={s.heroBottom}><Text style={s.heroMeta}>BEGINNER FRIENDLY</Text><Text style={s.heroMeta}>15 SEC REST</Text></View></View>
      <View style={s.challengeCard}><View style={s.row}><Text style={s.challengeTitle}>7-DAY HOME CHALLENGE</Text><Text style={s.challengeBadge}>{Math.min(7,completedDateKeys.length)}/7 DAYS</Text></View><Text style={s.challengeSub}>10 minutes daily • Bodyweight only • Build control, strength and consistency</Text>{DAY_CHALLENGE.map((d,i)=><View key={d[0]} style={s.dayRow}><Text style={s.dayLabel}>{d[0]}</Text><View style={{flex:1}}><Text style={s.dayFocus}>{d[1]}</Text><Text style={s.dayHint}>{d[2]}</Text></View><Text style={s.dayMark}>{history.some(h=>h.challengeDay===i+1)?'✓':'○'}</Text></View>)}<Pressable style={s.challengeButton} onPress={startChallenge}><Text style={s.challengeButtonText}>START DAY {challengeDayIndex+1} • {challengeDay[1].toUpperCase()}  →</Text></Pressable><Text style={s.reminderHint}>Results vary. Seven days builds a starting habit; visible body changes usually need longer and consistent training.</Text></View>
      <Text style={s.heading}>Choose your focus</Text><View style={s.grid}>{SECTIONS.map((x,i)=><Pressable key={x} onPress={()=>setSection(x)} style={[s.tile, section===x && s.tileActive]}><Text style={s.tileIcon}>{['💪','⚡','🔥','🦵','🏋️','🌌'][i]}</Text><Text style={[s.tileText,section===x && {color:COLORS.white}]}>{x}</Text><Text style={s.tileSmall}>8 MOVES</Text></Pressable>)}</View>
      <View style={s.row}><Text style={s.heading}>Your trainer</Text><View style={s.switcher}>{['Male','Female'].map(g=><Pressable key={g} onPress={()=>setGender(g)} style={[s.switchBtn,gender===g&&s.switchActive]}><Text style={[s.switchText,gender===g&&{color:COLORS.white}]}>{g}</Text></Pressable>)}</View></View>
      <View style={s.trainer}><View style={s.trainerOrb}><Text style={{fontSize:58}}>{gender==='Male'?'🧍‍♂️':'🧍‍♀️'}</Text></View><View style={{flex:1}}><Text style={s.trainerTitle}>{gender} coach</Text><Text style={s.sub}>Follow the exercise cards and spoken cues. Move slowly and keep good form.</Text></View></View>
      <View style={s.reminderCard}>
        <View style={s.row}><View style={{flex:1}}><Text style={s.trainerTitle}>Daily workout reminder</Text><Text style={s.sub}>A gentle evening nudge, every day.</Text></View>
          <Pressable disabled={reminderBusy} onPress={()=>updateReminder(!reminderEnabled,reminderHour)} style={[s.reminderToggle,reminderEnabled&&s.reminderToggleOn]}><Text style={s.reminderToggleText}>{reminderBusy?'…':reminderEnabled?'ON':'OFF'}</Text></Pressable>
        </View>
        <Text style={s.reminderLabel}>REMIND ME AT</Text>
        <View style={s.timeChoices}>{REMINDER_TIMES.map(t=><Pressable key={t.hour} onPress={()=>updateReminder(reminderEnabled,t.hour)} style={[s.timeChip,reminderHour===t.hour&&s.timeChipActive]}><Text style={[s.timeText,reminderHour===t.hour&&s.timeTextActive]}>{t.label}</Text></Pressable>)}</View>
        <Text style={s.reminderHint}>Requires notification permission. You can change this time or turn reminders off anytime.</Text>
      </View>
      <Pressable style={s.primary} onPress={startWorkout}><Text style={s.primaryText}>START 10-MINUTE WORKOUT  →</Text></Pressable>
      <Pressable style={s.secondary} onPress={()=>setScreen('history')}><Text style={s.secondaryText}>VIEW WORKOUT HISTORY  ↗</Text></Pressable>
      <Text style={s.foot}>7-DAY STARTER CHALLENGE • CONSISTENCY OVER INTENSITY</Text>
    </ScrollView>}
    {screen === 'workout' && <ScrollView style={{flex:1}} contentContainerStyle={s.content}>
      <View style={s.workTop}><Pressable onPress={()=>{setRunning(false);setScreen('home')}}><Text style={s.back}>‹  EXIT</Text></Pressable><Text style={s.eyebrow}>{section.toUpperCase()} • MOVE {index+1}/{exercises.length}</Text></View>
      <View style={s.progress}><View style={[s.progressFill,{width:((index+(rest?0.5:0))/exercises.length*100)+'%'}]}/></View>
      <View style={s.demo}>
        <Text style={s.demoLabel}>{rest?(index===exercises.length-1?'FINAL COOL-DOWN':'RECOVERY'):'ANIMATED MOVEMENT GUIDE'}</Text>
        {rest ? <Text style={{fontSize:58,marginTop:22}}>🌬️</Text> : <ExerciseAnimation name={current[0]} phase={demoPhase}/>}
        <Text style={s.demoTitle}>{rest?(index===exercises.length-1?'Cool down and breathe':'Breathe and reset'):current[0]}</Text>
        <Text style={s.demoHint}>{rest?'Relax your shoulders. Take slow, steady breaths.':'Watch the movement guide loop, then follow the steps below.'}</Text>
      </View>
      <Text style={s.exerciseTitle}>{rest?'Short rest':current[0]}</Text>
      {!rest && <View style={s.instructionCard}><Text style={s.instructionHeading}>STEP-BY-STEP GUIDE</Text>{(HOW_TO[current[0]] || HOW_TO_FALLBACK).map((step,i)=><View key={i} style={s.stepRow}><Text style={s.stepNumber}>{i+1}</Text><Text style={s.stepText}>{step}</Text></View>)}<Text style={s.formTip}>FORM TIP: Stop if you feel pain, dizziness or unusual shortness of breath.</Text></View>}
      <Text style={s.sub}>{rest?(index===exercises.length-1?'Your 10-minute session ends after this recovery.':'Prepare for the next movement.'):'Keep the movement controlled. Quality matters more than speed.'}</Text>
      <Text style={s.timer}>{format(remaining)}</Text><Text style={s.timerCaption}>{rest?(index===exercises.length-1?'COOL-DOWN TIMER':'REST TIMER'):'TIME REMAINING'}</Text>
      <View style={s.controls}><Pressable style={s.secondary} onPress={reset}><Text style={s.secondaryText}>RESET</Text></Pressable><Pressable style={s.primarySmall} onPress={toggleRun}><Text style={s.primaryText}>{running?'PAUSE':remaining===0?'CONTINUE':'START'}</Text></Pressable></View>
      <Pressable style={s.next} onPress={next}><Text style={s.nextText}>{rest&&index===exercises.length-1?'FINISH / SKIP COOL-DOWN':index===exercises.length-1?'FINISH WORKOUT':'SKIP / NEXT  →'}</Text></Pressable>
      <Pressable onPress={()=>speak(rest?'Take a breath and prepare for the next movement.':current[0]+'. Keep your core engaged and breathe steadily.')} style={s.voice}><Text style={s.voiceText}>🔊  REPEAT COACHING CUE</Text></Pressable>
    </ScrollView>}
    {screen === 'complete' && <View style={[s.content,s.center]}><Text style={{fontSize:70}}>🏆</Text><Text style={s.heroTitle}>{done === exercises.length ? 'Session complete!' : 'Session ended'}</Text><Text style={s.sub}>{done === exercises.length ? "You showed up for yourself today. That's a win." : done + ' of ' + exercises.length + ' movements completed. Every step counts.'}</Text><View style={s.stat}><Text style={s.statNum}>{done === exercises.length ? '10' : done}</Text><Text style={s.statLabel}>{done === exercises.length ? 'MINUTES COMPLETED' : 'MOVES COMPLETED'}</Text></View><Pressable style={s.primary} onPress={()=>setScreen('home')}><Text style={s.primaryText}>BACK TO HOME</Text></Pressable></View>}
    {screen === 'history' && <View style={s.content}><Pressable onPress={()=>setScreen('home')}><Text style={s.back}>‹  BACK</Text></Pressable><Text style={s.heroTitle}>Your progress</Text><Text style={s.sub}>Every completed session is saved on this device.</Text><View style={s.stat}><Text style={s.statNum}>{history.length}</Text><Text style={s.statLabel}>COMPLETED SESSIONS</Text></View>{history.length===0?<Text style={s.sub}>No workouts yet. Complete your first 10-minute session to start your history.</Text>:history.map((h,i)=><View key={i} style={s.historyItem}><Text style={s.historyTitle}>{h.section}</Text><Text style={s.historyDate}>{h.date}  •  {h.minutes} min  •  {h.moves ?? 8}/8 moves</Text></View>)}</View>}
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:COLORS.bg},header:{paddingHorizontal:22,paddingTop:12,paddingBottom:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},brand:{fontSize:25,fontWeight:'900',letterSpacing:3,color:COLORS.white},tag:{fontSize:9,color:COLORS.muted,letterSpacing:2,marginTop:3},avatar:{width:42,height:42,borderRadius:14,backgroundColor:COLORS.panel2,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.line},
 content:{padding:20,paddingBottom:38,flexGrow:1},hero:{backgroundColor:COLORS.panel,borderRadius:25,padding:22,borderWidth:1,borderColor:'#2C3A5E',marginBottom:25},eyebrow:{fontSize:10,color:COLORS.blue,fontWeight:'800',letterSpacing:2},heroTitle:{fontSize:34,color:COLORS.white,fontWeight:'900',lineHeight:39,marginTop:12},sub:{fontSize:13,color:COLORS.muted,lineHeight:20,marginTop:9},heroBottom:{flexDirection:'row',justifyContent:'space-between',marginTop:25},heroMeta:{fontSize:9,color:COLORS.purple,fontWeight:'800',letterSpacing:1.2},heading:{fontSize:18,color:COLORS.white,fontWeight:'800',marginBottom:14,marginTop:2},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:25},tile:{width:'48%',backgroundColor:COLORS.panel,borderRadius:18,padding:15,borderWidth:1,borderColor:COLORS.line,minHeight:112},tileActive:{borderColor:COLORS.blue,backgroundColor:'#182743'},tileIcon:{fontSize:23},tileText:{fontSize:14,color:COLORS.muted,fontWeight:'800',marginTop:8},tileSmall:{fontSize:9,color:COLORS.muted,letterSpacing:1.4,marginTop:5},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},switcher:{flexDirection:'row',backgroundColor:COLORS.panel,borderRadius:12,padding:3},switchBtn:{paddingHorizontal:10,paddingVertical:8,borderRadius:9},switchActive:{backgroundColor:COLORS.panel2},switchText:{color:COLORS.muted,fontSize:11,fontWeight:'700'},trainer:{flexDirection:'row',alignItems:'center',gap:14,backgroundColor:COLORS.panel,borderRadius:18,padding:14,marginBottom:20,borderWidth:1,borderColor:COLORS.line},trainerOrb:{width:86,height:86,borderRadius:22,backgroundColor:COLORS.panel2,alignItems:'center',justifyContent:'center'},trainerTitle:{color:COLORS.white,fontSize:16,fontWeight:'800'},primary:{backgroundColor:COLORS.blue,borderRadius:15,padding:17,alignItems:'center',marginTop:4},primaryText:{color:'#07101D',fontWeight:'900',fontSize:12,letterSpacing:1},secondary:{borderWidth:1,borderColor:COLORS.line,borderRadius:15,padding:15,alignItems:'center',marginTop:11},secondaryText:{color:COLORS.white,fontWeight:'800',fontSize:11,letterSpacing:1},foot:{fontSize:9,color:COLORS.muted,textAlign:'center',letterSpacing:1.1,marginTop:24},workTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},back:{color:COLORS.blue,fontWeight:'800',fontSize:12,marginBottom:22},progress:{height:5,backgroundColor:COLORS.panel2,borderRadius:4,overflow:'hidden',marginTop:4},progressFill:{height:5,backgroundColor:COLORS.blue},demo:{height:245,backgroundColor:COLORS.panel,borderRadius:25,marginTop:24,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.line},demoLabel:{color:COLORS.blue,fontSize:9,letterSpacing:2,fontWeight:'900'},animCanvas:{height:140,width:'100%',alignItems:'center',justifyContent:'center',marginTop:4,position:'relative'},seatedHead:{position:'absolute',left:124,top:12,width:26,height:26,borderRadius:13,backgroundColor:'#F3C58B'},seatedTorso:{position:'absolute',left:128,top:38,width:34,height:57,borderRadius:13,backgroundColor:COLORS.blue},wallLine:{position:'absolute',right:38,top:14,bottom:13,width:4,backgroundColor:'#566581',borderRadius:3},wallFigure:{position:'absolute',left:116,top:21,width:82,height:100},wallHead:{position:'absolute',left:17,top:0,width:24,height:24,borderRadius:12,backgroundColor:'#F3C58B'},wallTorso:{position:'absolute',left:17,top:22,width:33,height:53,borderRadius:13,backgroundColor:COLORS.blue},wallLegs:{position:'absolute',left:20,top:69,width:50,height:14,borderRadius:8,backgroundColor:'#A6B4D1'},sideKnee:{position:'absolute',right:82,top:22,width:35,height:13,borderRadius:7,backgroundColor:'#A6B4D1',transform:[{rotate:'20deg'}]},plankFigure:{position:'absolute',left:60,top:36,width:230,height:65},plankForearm:{position:'absolute',left:70,top:75,width:11,height:30,borderRadius:6,backgroundColor:'#F3C58B'},animViewLabel:{position:'absolute',bottom:0,color:COLORS.muted,fontSize:8,fontWeight:'800',letterSpacing:1,textAlign:'center'},standingFigure:{position:'absolute',top:1,width:84,height:140,alignItems:'center'},standHead:{width:23,height:23,borderRadius:12,backgroundColor:'#F3C58B',borderWidth:2,borderColor:'#FFE0B8',zIndex:2},standTorso:{position:'absolute',top:24,width:34,height:55,borderRadius:13,backgroundColor:COLORS.blue,borderWidth:1,borderColor:'#A5DFFF'},sideBody:{position:'absolute',left:50,top:37,width:235,height:42},sideHead:{position:'absolute',left:-18,top:4,width:28,height:28,borderRadius:14,backgroundColor:'#F3C58B'},sideTorso:{position:'absolute',left:10,top:6,width:130,height:25,borderRadius:12,backgroundColor:COLORS.blue},sideLegs:{position:'absolute',right:0,top:8,width:95,height:15,borderRadius:8,backgroundColor:'#A6B4D1'},supineBody:{position:'absolute',left:34,top:65,width:240,height:35},supineHead:{position:'absolute',left:-18,top:0,width:28,height:28,borderRadius:14,backgroundColor:'#F3C58B'},supineTorso:{position:'absolute',left:7,top:7,width:128,height:25,borderRadius:12,backgroundColor:COLORS.blue},quadHead:{position:'absolute',left:42,top:51,width:27,height:27,borderRadius:14,backgroundColor:'#F3C58B'},quadTorso:{position:'absolute',left:67,top:63,width:155,height:23,borderRadius:12,backgroundColor:COLORS.blue},challengeButton:{backgroundColor:COLORS.blue,borderRadius:13,padding:14,alignItems:'center',marginTop:15},challengeButtonText:{color:'#07101D',fontWeight:'900',fontSize:10,letterSpacing:1},demoTitle:{fontSize:24,color:COLORS.white,fontWeight:'900',textAlign:'center',marginTop:12},demoHint:{fontSize:12,color:COLORS.muted,textAlign:'center',lineHeight:18,marginTop:9,paddingHorizontal:20},instructionCard:{backgroundColor:COLORS.panel,borderRadius:18,padding:15,borderWidth:1,borderColor:COLORS.line,marginTop:16},instructionHeading:{fontSize:10,color:COLORS.blue,fontWeight:'900',letterSpacing:1.5,marginBottom:12},stepRow:{flexDirection:'row',alignItems:'flex-start',marginBottom:10,gap:10},stepNumber:{width:23,height:23,borderRadius:12,backgroundColor:COLORS.panel2,color:COLORS.blue,textAlign:'center',textAlignVertical:'center',fontSize:11,fontWeight:'900',overflow:'hidden',paddingTop:3},stepText:{flex:1,color:COLORS.white,fontSize:12,lineHeight:18},formTip:{color:COLORS.muted,fontSize:10,lineHeight:15,marginTop:5},challengeCard:{backgroundColor:COLORS.panel,borderRadius:20,padding:16,borderWidth:1,borderColor:'#2C3A5E',marginBottom:24},challengeTitle:{fontSize:12,color:COLORS.white,fontWeight:'900',letterSpacing:1},challengeBadge:{fontSize:10,color:COLORS.blue,fontWeight:'900'},challengeSub:{fontSize:11,color:COLORS.muted,marginTop:7,marginBottom:12},dayRow:{flexDirection:'row',alignItems:'center',paddingVertical:9,borderTopWidth:1,borderTopColor:COLORS.line,gap:10},dayLabel:{width:48,color:COLORS.blue,fontSize:10,fontWeight:'900'},dayFocus:{color:COLORS.white,fontSize:12,fontWeight:'800'},dayHint:{color:COLORS.muted,fontSize:10,marginTop:2},dayMark:{color:COLORS.green,fontSize:18,fontWeight:'900'},exerciseTitle:{fontSize:28,color:COLORS.white,fontWeight:'900',marginTop:24},timer:{fontSize:76,color:COLORS.white,fontWeight:'200',textAlign:'center',fontVariant:['tabular-nums'],marginTop:20},timerCaption:{fontSize:10,color:COLORS.blue,textAlign:'center',letterSpacing:2,fontWeight:'800'},controls:{flexDirection:'row',gap:10,marginTop:24,alignItems:'center'},primarySmall:{flex:1,backgroundColor:COLORS.blue,borderRadius:15,padding:16,alignItems:'center'},next:{padding:17,alignItems:'center'},nextText:{color:COLORS.purple,fontSize:11,fontWeight:'900',letterSpacing:1},voice:{alignItems:'center',padding:12},voiceText:{color:COLORS.muted,fontSize:10,fontWeight:'800'},center:{justifyContent:'center',alignItems:'center'},stat:{backgroundColor:COLORS.panel,borderWidth:1,borderColor:COLORS.line,borderRadius:20,padding:25,alignItems:'center',marginVertical:25,minWidth:180},statNum:{fontSize:48,color:COLORS.blue,fontWeight:'900'},statLabel:{fontSize:9,color:COLORS.muted,letterSpacing:1.5,fontWeight:'800'},historyItem:{padding:16,backgroundColor:COLORS.panel,borderRadius:14,borderWidth:1,borderColor:COLORS.line,marginTop:10},historyTitle:{fontSize:15,color:COLORS.white,fontWeight:'800'},historyDate:{fontSize:11,color:COLORS.muted,marginTop:5},reminderCard:{backgroundColor:COLORS.panel,borderRadius:18,padding:16,borderWidth:1,borderColor:COLORS.line,marginBottom:16},reminderToggle:{backgroundColor:COLORS.panel2,borderRadius:12,paddingHorizontal:16,paddingVertical:10,borderWidth:1,borderColor:COLORS.line},reminderToggleOn:{backgroundColor:'#173A43',borderColor:COLORS.green},reminderToggleText:{color:COLORS.white,fontWeight:'900',fontSize:11},reminderLabel:{color:COLORS.blue,fontSize:9,fontWeight:'900',letterSpacing:1.5,marginTop:18,marginBottom:9},timeChoices:{flexDirection:'row',flexWrap:'wrap',gap:8},timeChip:{borderWidth:1,borderColor:COLORS.line,borderRadius:10,paddingHorizontal:12,paddingVertical:10},timeChipActive:{backgroundColor:'#203653',borderColor:COLORS.blue},timeText:{fontSize:10,color:COLORS.muted,fontWeight:'700'},timeTextActive:{color:COLORS.white},reminderHint:{fontSize:10,color:COLORS.muted,lineHeight:16,marginTop:12}
});