import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, Pressable, StyleSheet, StatusBar, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import * as Notifications from 'expo-notifications';

const COLORS = { bg:'#080B16', panel:'#12182A', panel2:'#19223A', blue:'#54B8FF', purple:'#9C7BFF', white:'#F4F6FF', muted:'#9AA6C3', green:'#56D6A2', line:'#26314D' };
const PLANS = {
  Biceps: [['Arm circles','60 sec'],['Standing curls (no weights)','60 sec'],['Isometric biceps squeeze','60 sec'],['Towel biceps curl','60 sec'],['Hammer curls (no weights)','60 sec'],['Palm-up curl hold','60 sec'],['Slow curl pulses','60 sec'],['Biceps squeeze hold','60 sec']],
  Triceps: [['Arm extensions','60 sec'],['Wall push-ups','60 sec'],['Overhead reach and extend','60 sec'],['Knee triceps push-up','60 sec'],['Triceps kickbacks (no weights)','60 sec'],['Wall triceps press','60 sec'],['Arm pulses','60 sec'],['Close-grip wall push-ups','60 sec']],
  'Belly / Core': [['Standing knee drives','60 sec'],['Dead bug','60 sec'],['Forearm plank','60 sec'],['Bird dog','60 sec'],['Standing oblique crunches','60 sec'],['Heel taps','60 sec'],['Knee-to-chest crunch','60 sec'],['Seated knee tucks','60 sec']],
  Legs: [['Bodyweight squats','60 sec'],['Reverse lunges','60 sec'],['Glute bridges','60 sec'],['Calf raises','60 sec'],['Wall sit','60 sec'],['Side lunges','60 sec'],['Standing leg raises','60 sec'],['Squat hold','60 sec']],
  Chest: [['Wall push-ups','60 sec'],['Incline push-ups','60 sec'],['Knee push-ups','60 sec'],['Wide arm press (isometric)','60 sec'],['Wall press hold','60 sec'],['Incline push-up hold','60 sec'],['Chest squeeze','60 sec'],['Slow wall push-ups','60 sec']],
  'Full Body': [['Squats','60 sec'],['Incline push-ups','60 sec'],['Mountain climbers (slow)','60 sec'],['Glute bridge','60 sec'],['Alternating reverse lunges','60 sec'],['Standing cross-body crunch','60 sec'],['Bird dog','60 sec'],['Squat to calf raise','60 sec']]
};
const SECTIONS = Object.keys(PLANS);
const REMINDER_TIMES = [{label:'6:00 PM',hour:18},{label:'7:00 PM',hour:19},{label:'8:00 PM',hour:20},{label:'9:00 PM',hour:21}];
const secondsFor = s => Number.parseInt(s, 10) || 45;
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
  const exercises = useMemo(() => PLANS[section], [section]);
  const current = exercises[index] || exercises[0];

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
  const startWorkout = () => { setIndex(0); setDone(0); setRest(false); setRemaining(secondsFor(exercises[0][1])); setScreen('workout'); setRunning(false); };
  const completeWorkout = completedMoves => {
    setRunning(false);
    if (completedMoves > 0) {
      const estimatedSeconds = completedMoves * 60 + Math.max(0, completedMoves - 1) * 15;
      const entry = {
        date: new Date().toLocaleDateString(),
        section,
        moves: completedMoves,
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
      }
      return;
    }
    const completedMoves = done + 1;
    setDone(completedMoves);
    if (index >= exercises.length - 1) {
      completeWorkout(completedMoves);
      return;
    }
    setRest(true);
    setRemaining(15);
    setRunning(true);
    speak('Movement complete. Rest for 15 seconds.');
  };

  const next = () => {
    setRunning(false);
    if (rest) {
      if (index < exercises.length - 1) {
        const nextIndex = index + 1;
        setIndex(nextIndex);
        setRest(false);
        setRemaining(secondsFor(exercises[nextIndex][1]));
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
    {screen === 'workout' && <View style={s.content}>
      <View style={s.workTop}><Pressable onPress={()=>{setRunning(false);setScreen('home')}}><Text style={s.back}>‹  EXIT</Text></Pressable><Text style={s.eyebrow}>{section.toUpperCase()} • MOVE {index+1}/{exercises.length}</Text></View>
      <View style={s.progress}><View style={[s.progressFill,{width:((index+(rest?0.5:0))/exercises.length*100)+'%'}]}/></View>
      <View style={s.demo}><Text style={{fontSize:74}}>{rest?'🌬️':gender==='Male'?'🏃‍♂️':'🏃‍♀️'}</Text><Text style={s.demoLabel}>{rest?'RECOVER & BREATHE':'TRAINER DEMONSTRATION'}</Text></View>
      <Text style={s.exerciseTitle}>{rest?'Short rest':current[0]}</Text><Text style={s.sub}>{rest?'Relax your shoulders and breathe steadily.':'Move with control. Stop if you feel pain or dizziness.'}</Text>
      <Text style={s.timer}>{format(remaining)}</Text><Text style={s.timerCaption}>{rest?'REST TIMER':'TIME REMAINING'}</Text>
      <View style={s.controls}><Pressable style={s.secondary} onPress={reset}><Text style={s.secondaryText}>RESET</Text></Pressable><Pressable style={s.primarySmall} onPress={toggleRun}><Text style={s.primaryText}>{running?'PAUSE':remaining===0?'CONTINUE':'START'}</Text></Pressable></View>
      <Pressable style={s.next} onPress={next}><Text style={s.nextText}>{index===exercises.length-1&&!rest?'FINISH WORKOUT':'SKIP / NEXT  →'}</Text></Pressable>
      <Pressable onPress={()=>speak(rest?'Take a breath and prepare for the next movement.':current[0]+'. Keep your core engaged and breathe steadily.')} style={s.voice}><Text style={s.voiceText}>🔊  REPEAT COACHING CUE</Text></Pressable>
    </View>}
    {screen === 'complete' && <View style={[s.content,s.center]}><Text style={{fontSize:70}}>🏆</Text><Text style={s.heroTitle}>{done === exercises.length ? 'Session complete!' : 'Session ended'}</Text><Text style={s.sub}>{done === exercises.length ? "You showed up for yourself today. That's a win." : done + ' of ' + exercises.length + ' movements completed. Every step counts.'}</Text><View style={s.stat}><Text style={s.statNum}>{done === exercises.length ? '10' : done}</Text><Text style={s.statLabel}>{done === exercises.length ? 'MINUTES COMPLETED' : 'MOVES COMPLETED'}</Text></View><Pressable style={s.primary} onPress={()=>setScreen('home')}><Text style={s.primaryText}>BACK TO HOME</Text></Pressable></View>}
    {screen === 'history' && <View style={s.content}><Pressable onPress={()=>setScreen('home')}><Text style={s.back}>‹  BACK</Text></Pressable><Text style={s.heroTitle}>Your progress</Text><Text style={s.sub}>Every completed session is saved on this device.</Text><View style={s.stat}><Text style={s.statNum}>{history.length}</Text><Text style={s.statLabel}>COMPLETED SESSIONS</Text></View>{history.length===0?<Text style={s.sub}>No workouts yet. Complete your first 10-minute session to start your history.</Text>:history.map((h,i)=><View key={i} style={s.historyItem}><Text style={s.historyTitle}>{h.section}</Text><Text style={s.historyDate}>{h.date}  •  {h.minutes} min  •  {h.moves ?? 8}/8 moves</Text></View>)}</View>}
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:COLORS.bg},header:{paddingHorizontal:22,paddingTop:12,paddingBottom:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},brand:{fontSize:25,fontWeight:'900',letterSpacing:3,color:COLORS.white},tag:{fontSize:9,color:COLORS.muted,letterSpacing:2,marginTop:3},avatar:{width:42,height:42,borderRadius:14,backgroundColor:COLORS.panel2,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.line},
 content:{padding:20,paddingBottom:38,flexGrow:1},hero:{backgroundColor:COLORS.panel,borderRadius:25,padding:22,borderWidth:1,borderColor:'#2C3A5E',marginBottom:25},eyebrow:{fontSize:10,color:COLORS.blue,fontWeight:'800',letterSpacing:2},heroTitle:{fontSize:34,color:COLORS.white,fontWeight:'900',lineHeight:39,marginTop:12},sub:{fontSize:13,color:COLORS.muted,lineHeight:20,marginTop:9},heroBottom:{flexDirection:'row',justifyContent:'space-between',marginTop:25},heroMeta:{fontSize:9,color:COLORS.purple,fontWeight:'800',letterSpacing:1.2},heading:{fontSize:18,color:COLORS.white,fontWeight:'800',marginBottom:14,marginTop:2},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:25},tile:{width:'48%',backgroundColor:COLORS.panel,borderRadius:18,padding:15,borderWidth:1,borderColor:COLORS.line,minHeight:112},tileActive:{borderColor:COLORS.blue,backgroundColor:'#182743'},tileIcon:{fontSize:23},tileText:{fontSize:14,color:COLORS.muted,fontWeight:'800',marginTop:8},tileSmall:{fontSize:9,color:COLORS.muted,letterSpacing:1.4,marginTop:5},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},switcher:{flexDirection:'row',backgroundColor:COLORS.panel,borderRadius:12,padding:3},switchBtn:{paddingHorizontal:10,paddingVertical:8,borderRadius:9},switchActive:{backgroundColor:COLORS.panel2},switchText:{color:COLORS.muted,fontSize:11,fontWeight:'700'},trainer:{flexDirection:'row',alignItems:'center',gap:14,backgroundColor:COLORS.panel,borderRadius:18,padding:14,marginBottom:20,borderWidth:1,borderColor:COLORS.line},trainerOrb:{width:86,height:86,borderRadius:22,backgroundColor:COLORS.panel2,alignItems:'center',justifyContent:'center'},trainerTitle:{color:COLORS.white,fontSize:16,fontWeight:'800'},primary:{backgroundColor:COLORS.blue,borderRadius:15,padding:17,alignItems:'center',marginTop:4},primaryText:{color:'#07101D',fontWeight:'900',fontSize:12,letterSpacing:1},secondary:{borderWidth:1,borderColor:COLORS.line,borderRadius:15,padding:15,alignItems:'center',marginTop:11},secondaryText:{color:COLORS.white,fontWeight:'800',fontSize:11,letterSpacing:1},foot:{fontSize:9,color:COLORS.muted,textAlign:'center',letterSpacing:1.1,marginTop:24},workTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},back:{color:COLORS.blue,fontWeight:'800',fontSize:12,marginBottom:22},progress:{height:5,backgroundColor:COLORS.panel2,borderRadius:4,overflow:'hidden',marginTop:4},progressFill:{height:5,backgroundColor:COLORS.blue},demo:{height:205,backgroundColor:COLORS.panel,borderRadius:25,marginTop:24,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.line},demoLabel:{color:COLORS.muted,fontSize:9,letterSpacing:2,marginTop:12,fontWeight:'800'},exerciseTitle:{fontSize:28,color:COLORS.white,fontWeight:'900',marginTop:24},timer:{fontSize:76,color:COLORS.white,fontWeight:'200',textAlign:'center',fontVariant:['tabular-nums'],marginTop:20},timerCaption:{fontSize:10,color:COLORS.blue,textAlign:'center',letterSpacing:2,fontWeight:'800'},controls:{flexDirection:'row',gap:10,marginTop:24,alignItems:'center'},primarySmall:{flex:1,backgroundColor:COLORS.blue,borderRadius:15,padding:16,alignItems:'center'},next:{padding:17,alignItems:'center'},nextText:{color:COLORS.purple,fontSize:11,fontWeight:'900',letterSpacing:1},voice:{alignItems:'center',padding:12},voiceText:{color:COLORS.muted,fontSize:10,fontWeight:'800'},center:{justifyContent:'center',alignItems:'center'},stat:{backgroundColor:COLORS.panel,borderWidth:1,borderColor:COLORS.line,borderRadius:20,padding:25,alignItems:'center',marginVertical:25,minWidth:180},statNum:{fontSize:48,color:COLORS.blue,fontWeight:'900'},statLabel:{fontSize:9,color:COLORS.muted,letterSpacing:1.5,fontWeight:'800'},historyItem:{padding:16,backgroundColor:COLORS.panel,borderRadius:14,borderWidth:1,borderColor:COLORS.line,marginTop:10},historyTitle:{fontSize:15,color:COLORS.white,fontWeight:'800'},historyDate:{fontSize:11,color:COLORS.muted,marginTop:5},reminderCard:{backgroundColor:COLORS.panel,borderRadius:18,padding:16,borderWidth:1,borderColor:COLORS.line,marginBottom:16},reminderToggle:{backgroundColor:COLORS.panel2,borderRadius:12,paddingHorizontal:16,paddingVertical:10,borderWidth:1,borderColor:COLORS.line},reminderToggleOn:{backgroundColor:'#173A43',borderColor:COLORS.green},reminderToggleText:{color:COLORS.white,fontWeight:'900',fontSize:11},reminderLabel:{color:COLORS.blue,fontSize:9,fontWeight:'900',letterSpacing:1.5,marginTop:18,marginBottom:9},timeChoices:{flexDirection:'row',flexWrap:'wrap',gap:8},timeChip:{borderWidth:1,borderColor:COLORS.line,borderRadius:10,paddingHorizontal:12,paddingVertical:10},timeChipActive:{backgroundColor:'#203653',borderColor:COLORS.blue},timeText:{fontSize:10,color:COLORS.muted,fontWeight:'700'},timeTextActive:{color:COLORS.white},reminderHint:{fontSize:10,color:COLORS.muted,lineHeight:16,marginTop:12}
});