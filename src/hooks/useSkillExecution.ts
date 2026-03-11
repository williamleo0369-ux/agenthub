// AgentHub Skill Execution Hook
// 路径: src/hooks/useSkillExecution.ts

import { useState, useCallback } from 'react';
import { wsService, wsEvents } from '../lib/websocket';

export interface ExecutionStep {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  label: string;
  description?: string;
  timestamp: number;
}

export interface ExecutionResult {
  success: boolean;
  result?: unknown;
  error?: string;
  duration: number;
  steps: ExecutionStep[];
}

export interface ExecutionState {
  isExecuting: boolean;
  currentStep: number;
  steps: ExecutionStep[];
  result: ExecutionResult | null;
  progress: number;
}

const defaultSteps: ExecutionStep[] = [
  { id: '1', status: 'pending', label: 'Intent Recognition', description: 'Analyzing user request', timestamp: 0 },
  { id: '2', status: 'pending', label: 'Skill Selection', description: 'Matching best skill for task', timestamp: 0 },
  { id: '3', status: 'pending', label: 'Permission Check', description: 'Verifying required permissions', timestamp: 0 },
  { id: '4', status: 'pending', label: 'Execution', description: 'Running skill with parameters', timestamp: 0 },
  { id: '5', status: 'pending', label: 'Result Processing', description: 'Formatting output', timestamp: 0 },
];

export function useSkillExecution() {
  const [state, setState] = useState<ExecutionState>({
    isExecuting: false,
    currentStep: 0,
    steps: [...defaultSteps],
    result: null,
    progress: 0,
  });

  // Setup WebSocket listeners
  useState(() => {
    wsEvents.onExecutionStart((data: any) => {
      console.log('Execution started:', data);
    });

    wsEvents.onExecutionProgress((data: any) => {
      console.log('Execution progress:', data);
      if (data.step) {
        updateStep(data.step);
      }
    });

    wsEvents.onExecutionComplete((data: any) => {
      console.log('Execution complete:', data);
      completeExecution(data.result);
    });

    wsEvents.onExecutionError((data: any) => {
      console.log('Execution error:', data);
      failExecution(data.error);
    });
  });

  const updateStep = useCallback((stepIndex: number) => {
    setState((prev) => {
      const newSteps = [...prev.steps];
      if (stepIndex > 0 && stepIndex < newSteps.length) {
        newSteps[stepIndex - 1].status = 'completed';
        newSteps[stepIndex].status = 'running';
        newSteps[stepIndex].timestamp = Date.now();
      }
      return {
        ...prev,
        steps: newSteps,
        currentStep: stepIndex,
        progress: (stepIndex / newSteps.length) * 100,
      };
    });
  }, []);

  const startExecution = useCallback(async (skillId: string, prompt: string): Promise<ExecutionResult> => {
    // Reset state
    setState({
      isExecuting: true,
      currentStep: 0,
      steps: defaultSteps.map((s, i) => ({
        ...s,
        status: i === 0 ? 'running' : 'pending',
        timestamp: i === 0 ? Date.now() : 0,
      })),
      result: null,
      progress: 0,
    });

    // Simulate step progression (in real app, this would come from backend)
    const runSteps = async () => {
      for (let i = 1; i <= defaultSteps.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 1000));
        updateStep(i);
      }
    };

    // Notify server to start execution
    wsService.send('execute-skill', { skillId, prompt });

    // Run step simulation
    await runSteps();

    // Return mock result (in real app, this comes from WebSocket)
    return {
      success: true,
      result: { message: 'Execution completed successfully' },
      duration: 2000,
      steps: state.steps,
    };
  }, [updateStep]);

  const completeExecution = useCallback((result: unknown) => {
    setState((prev) => ({
      ...prev,
      isExecuting: false,
      progress: 100,
      result: {
        success: true,
        result,
        duration: Date.now() - prev.steps[0].timestamp,
        steps: prev.steps.map((s) => ({ ...s, status: 'completed' as const })),
      },
    }));
  }, []);

  const failExecution = useCallback((error: string) => {
    setState((prev) => ({
      ...prev,
      isExecuting: false,
      result: {
        success: false,
        error,
        duration: Date.now() - prev.steps[0].timestamp,
        steps: prev.steps,
      },
    }));
  }, []);

  const cancelExecution = useCallback(() => {
    wsService.send('cancel-execution', {});
    setState((prev) => ({
      ...prev,
      isExecuting: false,
      result: {
        success: false,
        error: 'Execution cancelled by user',
        duration: 0,
        steps: prev.steps,
      },
    }));
  }, []);

  return {
    ...state,
    startExecution,
    cancelExecution,
  };
}
