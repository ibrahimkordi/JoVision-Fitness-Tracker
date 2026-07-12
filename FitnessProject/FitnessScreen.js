import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Button, ScrollView, Pressable, Alert } from 'react-native';
import { useWorkoutTimer, validateWorkoutInput, formatTime } from './fitnessUtils';

const FitnessScreen = () => {
    // استدعاء الـ Custom Hook الخاص بساعة الإيقاف لفترات الراحة
    const { seconds, startTimer, stopTimer, resetTimer } = useWorkoutTimer();

    // حالات النموذج (Form States)
    const [exerciseName, setExerciseName] = useState('');
    const [sets, setSets] = useState('');
    const [reps, setReps] = useState('');
    const [weight, setWeight] = useState('');

    // حالة إدارة التاريخ الحالي المختار (يعتمد على صيغة YYYY-MM-DD للفلترة)
    const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
    
    // مصفوفة حفظ كافة التمارين لجميع الأيام
    const [workouts, setWorkouts] = useState([]);

    // دالة الانتقال للتاريخ السابق (Previous Day)
    function handlePreviousDay() {
        const date = new Date(currentDate);
        date.setDate(date.getDate() - 1);
        setCurrentDate(date.toISOString().split('T')[0]);
    }

    // دالة الانتقال للتاريخ التالي (Next Day)
    function handleNextDay() {
        const date = new Date(currentDate);
        date.setDate(date.getDate() + 1);
        setCurrentDate(date.toISOString().split('T')[0]);
    }

    // دالة معالجة زر الإرسال (Submit) للنموذج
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
            date: currentDate, // ربط التمرين باليوم المختار حالياً
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setWorkouts(function(prev) { return [newWorkout, ...prev]; });

        // تفريغ حقول الإدخال
        setExerciseName('');
        setSets('');
        setReps('');
        setWeight('');
    }

    // دالة معالجة حذف تمرين محدد
    function handleDeleteWorkout(id) {
        setWorkouts(function(prev) {
            return prev.filter(function(item) { return item.id !== id; });
        });
    }

    // فلترة المصفوفة لعرض تمارين اليوم المحدد حالياً فقط
    const filteredWorkouts = workouts.filter(function(item) {
        return item.date === currentDate;
    });

    return (
        <View style={styles.container}>
            {/* أزرار التنقل بين الأيام والتاريخ الحالي */}
            <View style={styles.dateNavigation}>
                <Button title="◀ Prev Day" onPress={handlePreviousDay} color="#16a085" />
                <Text style={styles.dateText}>{currentDate}</Text>
                <Button title="Next Day ▶" onPress={handleNextDay} color="#16a085" />
            </View>

            {/* ساعة إيقاف فترات الراحة (Stopwatch) */}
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

            {/* نموذج إدخال تمرين جديد (Workout Form) */}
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

            {/* قائمة عرض التمارين لليوم الحالي باستخدام ScrollView */}
            <Text style={styles.listTitle}>🏋️ Logged Exercises for Today</Text>
            <ScrollView style={styles.scrollContainer}>
                {filteredWorkouts.length === 0 ? (
                    <Text style={styles.emptyText}>No exercises logged for this date.</Text>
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
    dateNavigation: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    dateText: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
    timerCard: { backgroundColor: '#fff', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 15, elevation: 1 },
    timerLabel: { fontSize: 12, color: '#7f8c8d', fontWeight: 'bold' },
    timerNumber: { fontSize: 24, fontWeight: 'bold', color: '#2c3e50', marginVertical: 5 },
    timerButtons: { flexDirection: 'row', marginTop: 5 },
    inlineBtn: { paddingHorizontal: 15, paddingVertical: 6, borderRadius: 4, marginHorizontal: 5 },
    btnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
    formCard: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 15, elevation: 2 },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 8, marginBottom: 10, backgroundColor: '#fff', fontSize: 14 },
    inputRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
    flex1: { flex: 1 },
    mx10: { marginHorizontal: 10 },
    listTitle: { fontSize: 14, fontWeight: 'bold', color: '#34495e', marginBottom: 10 },
    scrollContainer: { flex: 1 },
    emptyText: { textAlign: 'center', color: '#95a5a6', fontStyle: 'italic', marginTop: 20 },
    workoutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 6, marginBottom: 8, elevation: 1 },
    rowLeft: { flex: 1 },
    exerciseNameText: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
    exerciseDetailsText: { fontSize: 13, color: '#7f8c8d', marginTop: 2 },
    timeText: { fontSize: 10, color: '#bdc3c7', marginTop: 4 },
    deleteBtn: { padding: 5, marginLeft: 10 },
    deleteText: { fontSize: 16 }
});

export default FitnessScreen;