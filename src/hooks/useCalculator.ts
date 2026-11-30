import { useEffect, useMemo, useState } from 'react';
import { CITY_DATA, DEFAULT_CITY_ID, getCityById } from '../data/cities';
import { createDefaultInput, switchCity } from '../data/defaults';
import { applyCityOverride, mergeCityOverrides } from '../domain/contributions';
import { calculatePayroll } from '../domain/payroll';
import type { CityOverride, PayrollInput } from '../domain/types';
import {
  clearAll,
  loadInput,
  loadOverrides,
  loadTheme,
  saveInput,
  saveOverrides,
  saveTheme,
} from '../state/storage';

export function useCalculator() {
  const fallback = useMemo(() => createDefaultInput(getCityById(DEFAULT_CITY_ID)), []);
  const [input, setInput] = useState<PayrollInput>(() => {
    const loaded = loadInput(fallback);
    if (!CITY_DATA.cities.some((city) => city.id === loaded.cityId)) {
      loaded.cityId = fallback.cityId;
    }
    const loadedCity = getCityById(loaded.cityId);
    if (!loadedCity.medical.tiers.some((tier) => tier.id === loaded.medicalTierId)) {
      loaded.medicalTierId = loadedCity.medical.defaultTierId;
    }
    if (loaded.incomeMode !== 'annual') loaded.incomeMode = 'monthly';
    if (loaded.salaryStructure !== 'split') loaded.salaryStructure = 'combined';
    if (!['salary', 'basic', 'custom'].includes(loaded.socialBaseMode)) loaded.socialBaseMode = 'salary';
    if (!['salary', 'basic', 'annual', 'custom'].includes(loaded.housingFundBaseMode)) loaded.housingFundBaseMode = 'salary';
    if (!Number.isFinite(loaded.dailyWorkHours) || loaded.dailyWorkHours <= 0 || loaded.dailyWorkHours > 24) loaded.dailyWorkHours = 8;
    if (!Number.isFinite(loaded.monthlyWorkDays) || loaded.monthlyWorkDays <= 0 || loaded.monthlyWorkDays > 31) loaded.monthlyWorkDays = 21.75;
    if (loaded.salaryStructure === 'split') {
      const basic = Math.max(0, loaded.basicSalary ?? loaded.salary);
      const performance = Math.max(0, loaded.performanceSalary ?? 0);
      loaded.basicSalary = basic;
      loaded.performanceSalary = performance;
      loaded.salary = basic + performance;
    } else {
      loaded.basicSalary = loaded.salary;
      loaded.performanceSalary = 0;
      if (loaded.socialBaseMode === 'basic') loaded.socialBaseMode = 'salary';
      if (loaded.housingFundBaseMode === 'basic') loaded.housingFundBaseMode = 'salary';
    }
    return loaded;
  });
  const [overrides, setOverrides] = useState<Record<string, CityOverride>>(() => loadOverrides());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  useEffect(() => {
    saveInput(input);
  }, [input]);

  useEffect(() => {
    saveOverrides(overrides);
  }, [overrides]);

  useEffect(() => {
    saveTheme(theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const baseCity = useMemo(() => getCityById(input.cityId), [input.cityId]);
  const city = useMemo(
    () => applyCityOverride(baseCity, overrides[input.cityId]),
    [baseCity, overrides, input.cityId],
  );
  const result = useMemo(() => calculatePayroll(input, city), [input, city]);
  const cityOverrides = overrides[input.cityId];

  function changeCity(cityId: string) {
    const nextCity = getCityById(cityId);
    setInput((current) => switchCity(current, nextCity));
  }

  function updateInput(patch: Partial<PayrollInput>) {
    setInput((current) => ({ ...current, ...patch }));
  }

  function setCityOverride(patch: CityOverride) {
    setOverrides((current) => ({
      ...current,
      [input.cityId]: mergeCityOverrides(current[input.cityId], patch),
    }));
  }

  function resetCityOverride() {
    setOverrides((current) => {
      const next = { ...current };
      delete next[input.cityId];
      return next;
    });
  }

  function resetAll() {
    clearAll();
    const next = createDefaultInput(getCityById(DEFAULT_CITY_ID));
    setInput(next);
    setOverrides({});
    setTheme('light');
  }

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  return {
    cities: CITY_DATA.cities,
    dataVersion: CITY_DATA.dataVersion,
    input,
    setInput,
    updateInput,
    baseCity,
    city,
    result,
    overrides,
    cityOverrides,
    setCityOverride,
    resetCityOverride,
    changeCity,
    resetAll,
    theme,
    toggleTheme,
  };
}
