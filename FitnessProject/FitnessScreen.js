import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, Button, ScrollView, Pressable, Alert, RefreshControl, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWorkoutTimer, validateWorkoutInput, formatTime } from './fitnessUtils';

const STORAGE_KEY = '@fitness_workouts';

const FitnessScreen = () => {
    const { seconds, startTimer, stopTimer, resetTimer } = useWorkoutTimer();

    const [exerciseName, setExerciseName] = useState('');
    const [sets, setSets] = useState('');
    const [reps, setReps] = useState('');
    const [weight, setWeight] = useState('');
    const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
    const [workouts, setWorkouts] = useState([]);
    const [refreshing, setRefreshing] = useState(false);

    // حالات الـ Stage III
    const [loading, setLoading] = useState(false);
    const [aiPlan, setAiPlan] = useState(null);
    const [fatigueData, setFatigueData] = useState(null);

    useEffect(function() { loadWorkouts(); }, []);

    const loadWorkouts = async () => {
        try {
            const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
            if (jsonValue != null) setWorkouts(JSON.parse(jsonValue));
        } catch (e) { console.error(e); }
    };

    const saveWorkouts = async (updatedList) => {
        try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList)); } 
        catch (e) { console.error(e); }
    };

    function handleSubmitWorkout() {
        if (!validateWorkoutInput(exerciseName, sets, reps, weight)) {
            Alert.alert("Invalid Input", "Please fill fields correctly.");
            return;
        }
        const newWorkout = {
            id: new Date().getTime().toString(),
            name: exerciseName.trim(),
            sets: parseInt(sets, 10),
            reps: parseInt(reps, 10),
            weight: parseFloat(weight),
            date: currentDate,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        const updated = [newWorkout, ...workouts];
        setWorkouts(updated);
        saveWorkouts(updated);
        setExerciseName(''); setSets(''); setReps(''); setWeight('');
    }

    // === استدعاءات سيرفر البايثون (Stage III) ===
    const handleGetPlan = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://10.0.2.2:5000/recommend', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workouts: workouts })
            });
            const result = await response.json();
            setAiPlan(result);
            setFatigueData(null); // مسح البيانات السابقة للعرض النظيف
        } catch (err) {
            Alert.alert("Connection Error", "Cannot connect to Flask server.");
        } finally { setLoading(false); }
    };

    const handleCheckFatigue = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://10.0.2.2:5000/fatigue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workouts: workouts })
            });
            const result = await response.json();
            setFatigueData(result);
            setAiPlan(null);
        } catch (err) {
            Alert.alert("Connection Error", "Cannot connect to Flask server.");
        } finally { setLoading(false); }
    };

    // ميزة تعبئة أول تمرين تلقائياً (Save Plan Tracker Option)
    function handleStartExercise(item) {
        setExerciseName(item.name);
        setSets(item.sets.toString());
        setReps(item.reps.toString());
        setWeight(item.weight.toString());
        Alert.alert("Form Filled", `${item.name} pre-populated successfully!`);
    }

    const filteredWorkouts = workouts.filter(item => item.date === currentDate);

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.title}>🏋️ AI Fitness Coach Dashboard</Text>

            {/* أزرار طلب تقارير الذكاء الاصطناعي */}
            <View style={styles.aiActionRow}>
                <Pressable style={[styles.aiBtn, {backgroundColor: '#9b59b6'}]} onPress={handleGetPlan}>
                    <Text style={styles.aiBtnText}>🤖 Get Workout Plan</Text>
                </Pressable>
                <Pressable style={[styles.aiBtn, {backgroundColor: '#e67e22'}]} onPress={handleCheckFatigue}>
                    <Text style={styles.aiBtnText}>⚡ Check Fatigue</Text>
                </Pressable>
            </View>

            {/* شريط التحميل المستمر */}
            {loading && <ActivityIndicator size="large" color="#3498db" style={{marginVertical: 10}} />}

            {/* لوحة عرض خطة التمرين المقترحة */}
            {aiPlan && (
                <View style={styles.aiResponseCard}>
                    <Text style={styles.cardHeaderTitle}>📋 AI Recommended Next Session</Text>
                    {aiPlan.variety_warning && <Text style={styles.warningAlert}>⚠️ Lack of variety detected in recent workouts!</Text>}
                    <Text style={styles.reasoningText}>{aiPlan.reasoning}</Text>
                    {aiPlan.next_workout.map((act, index) => (
                        <View key={index} style={styles.exerciseCardItem}>
                            <Text style={styles.exerciseItemName}>{act.name}</Text>
                            <Text style={styles.exerciseItemDetails}>{act.sets} sets x {act.reps} reps @ {act.weight} kg</Text>
                            <Pressable style={styles.startBtn} onPress={() => handleStartExercise(act)}>
                                <Text style={styles.startBtnText}>Start This Workout</Text>
                            </Pressable>
                        </View>
                    ))}
                </View>
            )}

            {/* لوحة عرض نقاط الإجهاد والاستشفاء */}
            {fatigueData && (
                <View style={styles.aiResponseCard}>
                    <Text style={styles.cardHeaderTitle}>⚡ Fatigue Recovery Report</Text>
                    <Text style={styles.fatigueScoreBig}>Score: {fatigueData.fatigue_score} / 100</Text>
                    <Text style={styles.fatigueLabelStatus}>Status: <Text style={{fontWeight: 'bold'}}>{fatigueData.label}</Text></Text>
                    <Text style={styles.reasoningText}>{fatigueData.rest_recommendation}</Text>
                </View>
            )}

            {/* نموذج الإدخال القياسي اليدوي لشاشة التتبع */}
            <Text style={styles.sectionDividerTitle}>✏️ Quick Manual Logger</Text>
            <View style={styles.formCard}>
                <TextInput style={styles.input} placeholder="Exercise Name" value={exerciseName} onChangeText={setExerciseName} />
                <View style={styles.inputRow}>
                    <TextInput style={[styles.input, styles.flex1]} placeholder="Sets" keyboardType="numeric" value={sets} onChangeText={setSets} />
                    <TextInput style={[styles.input, styles.flex1, {marginHorizontal: 8}]} placeholder="Reps" keyboardType="numeric" value={reps} onChangeText={setReps} />
                    <TextInput style={[styles.input, styles.flex1]} placeholder="Weight" keyboardType="numeric" value={weight} onChangeText={setWeight} />
                </View>
                <Button title="Log Exercise" onPress={handleSubmitWorkout} color="#2980b9" />
            </View>

            <Text style={styles.listTitle}>📅 Logged Exercises For ({currentDate})</Text>
            {filteredWorkouts.map(item => (
                <View key={item.id} style={styles.workoutRow}>
                    <Text style={styles.exerciseNameText}>{item.name} ({item.sets}x{item.reps})</Text>
                    <Text style={styles.timeText}>{item.weight} kg @ {item.timestamp}</Text>
                </View>
            ))}
            <View style={{height: 40}} />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 15, backgroundColor: '#f4f6f7' },
    title: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginVertical: 10, color: '#2c3e50' },
    aiActionRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    aiBtn: { flex: 1, padding: 12, borderRadius: 6, alignItems: 'center', marginHorizontal: 4 },
    aiBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
    aiResponseCard: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 15, borderLeftWidth: 5, borderLeftColor: '#9b59b6', elevation: 2 },
    cardHeaderTitle: { fontSize: 14, fontWeight: 'bold', color: '#2c3e50', marginBottom: 6 },
    warningAlert: { color: '#c0392b', fontSize: 11, fontWeight: 'bold', marginBottom: 4 },
    reasoningText: { fontSize: 12, color: '#555', fontStyle: 'italic', marginBottom: 10 },
    exerciseCardItem: { backgroundColor: '#f8f9fa', padding: 10, borderRadius: 6, marginBottom: 8 },
    exerciseItemName: { fontSize: 13, fontWeight: 'bold' },
    exerciseItemDetails: { fontSize: 12, color: '#7f8c8d', marginVertical: 2 },
    startBtn: { backgroundColor: '#2980b9', padding: 5, borderRadius: 4, width: 120, marginTop: 4 },
    startBtnText: { color: '#fff', fontSize: 11, textAlign: 'center' },
    fatigueScoreBig: { fontSize: 20, fontWeight: 'bold', color: '#c0392b', textAlign: 'center', marginVertical: 5 },
    fatigueLabelStatus: { fontSize: 14, textAlign: 'center', marginBottom: 5 },
    sectionDividerTitle: { fontSize: 13, fontWeight: 'bold', color: '#7f8c8d', marginBottom: 5, marginTop: 10 },
    formCard: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 15 },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 7, marginBottom: 8, backgroundColor: '#fff' },
    inputRow: { flexDirection: 'row', justifyContent: 'space-between' },
    flex1: { flex: 1 },
    listTitle: { fontSize: 13, fontWeight: 'bold', color: '#2c3e50', marginBottom: 6 },
    workoutRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', padding: 12, borderRadius: 6, marginBottom: 5 },
    exerciseNameText: { fontSize: 13, fontWeight: 'bold' },
    timeText: { fontSize: 12, color: '#7f8c8d' }
});

export default FitnessScreen;