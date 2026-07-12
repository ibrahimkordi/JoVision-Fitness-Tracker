import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, Button, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWorkoutTimer, validateWorkoutInput, formatTime } from './fitnessUtils';

const STORAGE_KEY = '@fitness_workouts';

const FitnessScreen = () => {
    const { seconds, startTimer, stopTimer, resetTimer } = useWorkoutTimer();

    // حالات الإدخال والتحكم
    const [exerciseName, setExerciseName] = useState('');
    const [sets, setSets] = useState('');
    const [reps, setReps] = useState('');
    const [weight, setWeight] = useState('');
    const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
    const [workouts, setWorkouts] = useState([]);
    const [refreshing, setRefreshing] = useState(false);

    // 1. تحميل البيانات من AsyncStorage عند فتح التطبيق
    useEffect(function() {
        loadWorkouts();
    }, []);

    const loadWorkouts = async () => {
        try {
            const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
            if (jsonValue != null) {
                setWorkouts(JSON.parse(jsonValue));
            }
        } catch (e) {
            Alert.alert("Error", "Failed to load workouts from storage.");
        }
    };

    // 2. دالة الحفظ التلقائي في الـ AsyncStorage عند كل إضافة أو حذف
    const saveWorkouts = async (updatedList) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
        } catch (e) {
            Alert.alert("Error", "Failed to save workouts to storage.");
        }
    };

    // 3. ميزة الـ Pull-to-Refresh لإعادة شحن البيانات
    const onRefresh = React.useCallback(async () => {
        setRefreshing(true);
        await loadWorkouts();
        setRefreshing(false);
    }, []);

    function handlePreviousDay() {
        const date = new Date(currentDate);
        date.setDate(date.getDate() - 1);
        setCurrentDate(date.toISOString().split('T')[0]);
    }

    function handleNextDay() {
        const date = new Date(currentDate);
        date.setDate(date.getDate() + 1);
        setCurrentDate(date.toISOString().split('T')[0]);
    }

    function handleSubmitWorkout() {
        if (!validateWorkoutInput(exerciseName, sets, reps, weight)) {
            Alert.alert("Invalid Input", "Please fill all fields correctly. Sets/Reps must be > 0, Weight >= 0.");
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

        setExerciseName('');
        setSets('');
        setReps('');
        setWeight('');
    }

    function handleDeleteWorkout(id) {
        const updated = workouts.filter(function(item) { return item.id !== id; });
        setWorkouts(updated);
        saveWorkouts(updated);
    }

    const filteredWorkouts = workouts.filter(function(item) {
        return item.date === currentDate;
    });

    // === 📊 حسابات الـ Streak Counter والـ Volume الـتفاعلية (Stage II) ===
    
    // حساب الـ Volume الإجمالي المرفوع (sets * reps * weight)
    const totalVolume = workouts.reduce(function(acc, curr) {
        return acc + (curr.sets * curr.reps * curr.weight);
    }, 0);

    // دالة احتساب الأيام المتتالية الملعوبة (Streak)
    function calculateStreak() {
        const uniqueDates = Array.from(new Set(workouts.map(w => w.date))).sort().reverse();
        if (uniqueDates.length === 0) return 0;

        let streak = 0;
        let todayStr = new Date().toISOString().split('T')[0];
        let checkDate = new Date(todayStr);

        // إذا لم يكن هناك تمرين اليوم، نتحقق من الأمس لبدء الحساب
        if (!uniqueDates.includes(todayStr)) {
            checkDate.setDate(checkDate.getDate() - 1);
            const yesterdayStr = checkDate.toISOString().split('T')[0];
            if (!uniqueDates.includes(yesterdayStr)) return 0;
        }

        // الدوران التنازلي لحساب الستريك المتتالي بالملي
        while (true) {
            const dateStr = checkDate.toISOString().split('T')[0];
            if (uniqueDates.includes(dateStr)) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    }

    const currentStreak = calculateStreak();

    return (
        <View style={styles.container}>
            {/* لوحة الصدارة: الستريك الناري والـ Volume الإجمالي */}
            <View style={styles.streakHeader}>
                <Text style={styles.streakText}>🔥 Streak: <Text style={styles.boldText}>{currentStreak} Days</Text></Text>
                <Text style={styles.volumeText}>🏋️ Total Vol: <Text style={styles.boldText}>{totalVolume} kg</Text></Text>
            </View>

            {/* أزرار التنقل بين الأيام */}
            <View style={styles.dateNavigation}>
                <Button title="◀ Prev Day" onPress={handlePreviousDay} color="#16a085" />
                <Text style={styles.dateText}>{currentDate}</Text>
                <Button title="Next Day ▶" onPress={handleNextDay} color="#16a085" />
            </View>

            {/* ساعة إيقاف فترات الراحة */}
            <View style={styles.timerCard}>
                <Text style={styles.timerLabel}>⏱️ Rest Period Timer</Text>
                <Text style={styles.timerNumber}>{formatTime(seconds)}</Text>
                <View style={styles.timerButtons}>
                    <Pressable style={[styles.inlineBtn, {backgroundColor: '#2ecc71'}]} onPress={startTimer}>
                        <Text style={styles.btnText}>Start</Text>
                    </Pressable>
                    <Pressable style={[styles.inlineBtn, {backgroundColor: '#e74c3c'}]} onPress={stopTimer}>
                        <Text style={styles.btnText}>Stop</Text>
                    </Pressable>
                    <Pressable style={[styles.inlineBtn, {backgroundColor: '#7f8c8d'}]} onPress={resetTimer}>
                        <Text style={styles.btnText}>Reset</Text>
                    </Pressable>
                </View>
            </View>

            {/* نموذج إدخال تمرين جديد */}
            <View style={styles.formCard}>
                <TextInput 
                    style={styles.input} 
                    placeholder="Exercise Name (e.g. Bench Press)" 
                    value={exerciseName}
                    onChangeText={setExerciseName}
                />
                <View style={styles.inputRow}>
                    <TextInput 
                        style={[styles.input, styles.flex1]} 
                        placeholder="Sets" 
                        keyboardType="numeric"
                        value={sets}
                        onChangeText={setSets}
                    />
                    <TextInput 
                        style={[styles.input, styles.flex1, styles.mx10]} 
                        placeholder="Reps" 
                        keyboardType="numeric"
                        value={reps}
                        onChangeText={setReps}
                    />
                    <TextInput 
                        style={[styles.input, styles.flex1]} 
                        placeholder="Weight (kg)" 
                        keyboardType="numeric"
                        value={weight}
                        onChangeText={setWeight}
                    />
                </View>
                <Button title="Log Exercise" onPress={handleSubmitWorkout} color="#2980b9" />
            </View>

            <Text style={styles.listTitle}>🏋️ Logged Exercises ({filteredWorkouts.length})</Text>
            
            {/* ScrollView مفعّل مع ميزة الـ Pull-to-Refresh */}
            <ScrollView 
                style={styles.scrollContainer}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2980b9']} />
                }
            >
                {filteredWorkouts.length === 0 ? (
                    <Text style={styles.emptyText}>No exercises logged for this date. Pull down to refresh.</Text>
                ) : (
                    filteredWorkouts.map(function(item) {
                        return (
                            <View key={item.id} style={styles.workoutRow}>
                                <View style={styles.rowLeft}>
                                    <Text style={styles.exerciseNameText}>{item.name}</Text>
                                    <Text style={styles.exerciseDetailsText}>
                                        {item.sets} sets x {item.reps} reps @ {item.weight} kg
                                    </Text>
                                    <Text style={styles.timeText}>🕒 {item.timestamp}</Text>
                                </View>
                                <Pressable onPress={function() { handleDeleteWorkout(item.id); }} style={styles.deleteBtn}>
                                    <Text style={styles.deleteText}>🗑️</Text>
                                </Pressable>
                            </View>
                        );
                    })
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 15, backgroundColor: '#f4f6f7' },
    streakHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#e67e22', elevation: 1 },
    streakText: { fontSize: 13, color: '#e67e22', fontWeight: 'bold' },
    volumeText: { fontSize: 13, color: '#2c3e50', fontWeight: 'bold' },
    boldText: { fontSize: 14, color: '#000' },
    dateNavigation: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    dateText: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
    timerCard: { backgroundColor: '#fff', padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 12, elevation: 1 },
    timerLabel: { fontSize: 11, color: '#7f8c8d', fontWeight: 'bold' },
    timerNumber: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50', marginVertical: 3 },
    timerButtons: { flexDirection: 'row', marginTop: 3 },
    inlineBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 4, marginHorizontal: 4 },
    btnText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
    formCard: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 12, elevation: 2 },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 7, marginBottom: 8, backgroundColor: '#fff', fontSize: 13 },
    inputRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
    flex1: { flex: 1 },
    mx10: { marginHorizontal: 10 },
    listTitle: { fontSize: 13, fontWeight: 'bold', color: '#34495e', marginBottom: 8 },
    scrollContainer: { flex: 1 },
    emptyText: { textAlign: 'center', color: '#95a5a6', fontStyle: 'italic', marginTop: 15, fontSize: 12 },
    workoutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 10, borderRadius: 6, marginBottom: 6, elevation: 1 },
    rowLeft: { flex: 1 },
    exerciseNameText: { fontSize: 14, fontWeight: 'bold', color: '#2c3e50' },
    exerciseDetailsText: { fontSize: 12, color: '#7f8c8d', marginTop: 1 },
    timeText: { fontSize: 10, color: '#bdc3c7', marginTop: 3 },
    deleteBtn: { padding: 4, marginLeft: 10 },
    deleteText: { fontSize: 15 }
});

export default FitnessScreen;