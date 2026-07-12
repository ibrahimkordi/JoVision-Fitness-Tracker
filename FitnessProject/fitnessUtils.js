import { useState, useEffect, useRef } from 'react';

// 1. Custom Hook لإدارة ساعة إيقاف فترات الراحة (Stopwatch)
export function useWorkoutTimer() {
    const [seconds, setSeconds] = useState(0);
    const [isActive, setIsActive] = useState(false);
    const intervalRef = useRef(null);

    function startTimer() {
        if (!isActive) {
            setIsActive(true);
        }
    }

    function stopTimer() {
        if (isActive) {
            setIsActive(false);
        }
    }

    function resetTimer() {
        setIsActive(false);
        setSeconds(0);
    }

    useEffect(function() {
        if (isActive) {
            intervalRef.current = setInterval(function() {
                setSeconds(function(prev) { return prev + 1; });
            }, 1000);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        }

        // Cleanup function لتنظيف الـ Interval عند حذف الـ Hook أو إيقافه
        return function() {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [isActive]);

    return { seconds, startTimer, stopTimer, resetTimer };
}

// 2. دالة التحقق من صحة مدخلات التمرين (Validation)
export function validateWorkoutInput(name, sets, reps, weight) {
    const parsedSets = parseInt(sets, 10);
    const parsedReps = parseInt(reps, 10);
    const parsedWeight = parseFloat(weight);

    const isNameValid = name && name.trim().length > 0;
    const isSetsValid = !isNaN(parsedSets) && parsedSets > 0;
    const isRepsValid = !isNaN(parsedReps) && parsedReps > 0;
    const isWeightValid = !isNaN(parsedWeight) && parsedWeight >= 0;

    return isNameValid && isSetsValid && isRepsValid && isWeightValid;
}

// 3. دالة تنسيق الوقت وعرض الثواني بشكل رقمي (00:00)
export function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const paddedMins = mins < 10 ? '0' + mins : mins;
    const paddedSecs = secs < 10 ? '0' + secs : secs;
    return paddedMins + ':' + paddedSecs;
}