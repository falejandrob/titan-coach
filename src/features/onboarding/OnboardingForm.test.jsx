import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import OnboardingForm from './OnboardingForm';

let mockHasPlan = false;
let mockProfileLoading = false;
let mockCurrentUser = { uid: 'test-uid', displayName: 'Juan' };
const mockMutate = vi.fn();
const mockCreateUser = {
  mutate: mockMutate,
  isPending: false
};

vi.mock('../../store/queries/userQueries', () => ({
  useUserProfile: () => ({
    data: mockHasPlan ? { hasPlan: true } : null,
    isLoading: mockProfileLoading
  }),
  useCreateUser: () => mockCreateUser
}));

const mockSaveWeightHistoryMutate = vi.fn();
vi.mock('../../store/queries/activityQueries', () => ({
  useSaveWeightHistory: () => ({
    mutate: mockSaveWeightHistoryMutate,
    isPending: false
  })
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser
  })
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  Navigate: ({ to }) => <div data-testid="redirect" data-to={to} />,
  useNavigate: () => mockNavigate
}));

describe('OnboardingForm Component', () => {
  beforeEach(() => {
    mockHasPlan = false;
    mockProfileLoading = false;
    mockCurrentUser = { uid: 'test-uid', displayName: 'Juan' };
    mockMutate.mockReset();
    mockNavigate.mockReset();
    mockSaveWeightHistoryMutate.mockReset();
  });

  it('renders loading state when profile is loading', () => {
    mockProfileLoading = true;
    const { container } = render(<OnboardingForm />);
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('redirects to dashboard if user profile hasPlan is true', () => {
    mockHasPlan = true;
    render(<OnboardingForm />);
    expect(screen.getByTestId('redirect')).toBeInTheDocument();
    expect(screen.getByTestId('redirect')).toHaveAttribute('data-to', '/dashboard');
  });

  it('handles Step 1 Validation correctly', () => {
    const { container } = render(<OnboardingForm />);

    // By default, name is prefilled with mockCurrentUser.displayName ("Juan")
    // Let's clear name and try to continue
    const nameInput = screen.getByPlaceholderText('Tu nombre');
    fireEvent.change(nameInput, { target: { value: '' } });

    // Trigger submit (which will fail validation for name & age)
    const form = container.querySelector('form');
    fireEvent.submit(form);

    // Verify "Nombre" is required error
    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();

    // Verify "Edad" is required error
    expect(screen.getByText('La edad es obligatoria')).toBeInTheDocument();

    // Fill invalid age (too young)
    fireEvent.change(nameInput, { target: { value: 'Juan Carlos' } });
    const ageInput = screen.getByPlaceholderText('Ej. 25');
    fireEvent.change(ageInput, { target: { value: '10' } });
    
    fireEvent.submit(form);

    expect(screen.getByText('La edad debe estar entre 13 y 100')).toBeInTheDocument();

    // Fill invalid age (too old)
    fireEvent.change(ageInput, { target: { value: '101' } });
    fireEvent.submit(form);

    expect(screen.getByText('La edad debe estar entre 13 y 100')).toBeInTheDocument();

    // Fill valid age and click Continue
    fireEvent.change(ageInput, { target: { value: '25' } });
    const continueBtn = screen.getByRole('button', { name: /Continuar/i });
    fireEvent.click(continueBtn);

    // Should transition to Step 2
    expect(screen.queryByText('Paso 1 de 4')).not.toBeInTheDocument();
    expect(screen.getByText('Paso 2 de 4')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument(); // Peso input
    expect(screen.getByPlaceholderText('Ej. 175')).toBeInTheDocument(); // Altura input
  });

  it('handles Step 2 Validation and Back button correctly', () => {
    const { container } = render(<OnboardingForm />);

    // Move to step 2 first
    const nameInput = screen.getByPlaceholderText('Tu nombre');
    fireEvent.change(nameInput, { target: { value: 'Juan Carlos' } });
    const ageInput = screen.getByPlaceholderText('Ej. 25');
    fireEvent.change(ageInput, { target: { value: '25' } });
    const continueBtn = screen.getByRole('button', { name: /Continuar/i });
    fireEvent.click(continueBtn);

    // Validate weight and height requirements by submitting
    const form = container.querySelector('form');
    fireEvent.submit(form);

    expect(screen.getByText('El peso es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La altura es obligatoria')).toBeInTheDocument();

    const weightInput = screen.getByPlaceholderText('0.0');
    const heightInput = screen.getByPlaceholderText('Ej. 175');

    // Invalid weight
    fireEvent.change(weightInput, { target: { value: '25' } });
    fireEvent.change(heightInput, { target: { value: '180' } });
    fireEvent.submit(form);
    expect(screen.getByText('El peso debe estar entre 30 y 300 kg')).toBeInTheDocument();

    // Invalid height
    fireEvent.change(weightInput, { target: { value: '80' } });
    fireEvent.change(heightInput, { target: { value: '90' } });
    fireEvent.submit(form);
    expect(screen.getByText('La altura debe estar entre 100 y 250 cm')).toBeInTheDocument();

    // Click "Atrás" to return to step 1
    const backBtn = screen.getByRole('button', { name: /Atrás/i });
    fireEvent.click(backBtn);

    expect(screen.getByText('Paso 1 de 4')).toBeInTheDocument();
    // Verify fields are retained
    expect(screen.getByPlaceholderText('Tu nombre')).toHaveValue('Juan Carlos');
    expect(screen.getByPlaceholderText('Ej. 25')).toHaveValue(25);
  });

  it('submits form with valid data and calls createUser.mutate', () => {
    render(<OnboardingForm />);

    // Fill Step 1
    const nameInput = screen.getByPlaceholderText('Tu nombre');
    fireEvent.change(nameInput, { target: { value: 'Juan Carlos' } });
    const ageInput = screen.getByPlaceholderText('Ej. 25');
    fireEvent.change(ageInput, { target: { value: '30' } });
    const continueBtn = screen.getByRole('button', { name: /Continuar/i });
    fireEvent.click(continueBtn);

    // Fill Step 2
    const weightInput = screen.getByPlaceholderText('0.0');
    const heightInput = screen.getByPlaceholderText('Ej. 175');
    fireEvent.change(weightInput, { target: { value: '82.5' } });
    fireEvent.change(heightInput, { target: { value: '178' } });
    fireEvent.click(continueBtn);

    // Fill Step 3
    fireEvent.click(screen.getByRole('button', { name: /Continuar/i }));

    // Fill Step 4
    fireEvent.click(screen.getByRole('button', { name: /Comenzar/i }));

    // Verify mutate call
    expect(mockMutate).toHaveBeenCalledTimes(1);
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'test-uid',
        data: expect.objectContaining({
          profile: expect.objectContaining({
            name: 'Juan Carlos',
            age: 30,
            gender: 'male',
            weight: 82.5,
            height: 178,
            activityLevel: 'sedentary',
            fitnessGoal: 'lose_fat'
          }),
          hasPlan: true
        })
      }),
      expect.any(Object)
    );

    // Trigger onSuccess to verify weight history and navigation
    const mutateArgs = mockMutate.mock.calls[0];
    const options = mutateArgs[1];
    options.onSuccess();

    expect(mockSaveWeightHistoryMutate).toHaveBeenCalledWith(
      { weight: 82.5 },
      expect.any(Object)
    );

    const weightHistoryArgs = mockSaveWeightHistoryMutate.mock.calls[0];
    const weightHistoryOptions = weightHistoryArgs[1];
    weightHistoryOptions.onSuccess();

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });
});
