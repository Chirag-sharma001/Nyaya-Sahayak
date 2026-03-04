import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import React from 'react';
import { useFormContext, Controller } from 'react-hook-form';

import type { AppSelectOption } from './AppSelect';
import type { RadioGroupProps } from '@mui/material/RadioGroup';
import type { RegisterOptions } from 'react-hook-form';



export type AppRadioGroupProps = Omit<RadioGroupProps, 'name'> & {
    name: string;
    label?: string;
    options: AppSelectOption[];
    rules?: RegisterOptions;
};

export const AppRadioGroup: React.FC<AppRadioGroupProps> = ({ name, label, options, rules, ...rest }) => {
    const context = useFormContext();

    const renderField = (fieldProps: any, error?: any) => (
        <FormControl error={!!error} component="fieldset" variant="standard">
            {label && <FormLabel component="legend">{label}</FormLabel>}
            <RadioGroup {...fieldProps} {...rest}>
                {options.map((opt) => (
                    <FormControlLabel key={opt.value} value={opt.value} control={<Radio />} label={opt.label} />
                ))}
            </RadioGroup>
            {error && <FormHelperText>{error?.message}</FormHelperText>}
        </FormControl>
    );

    if (!context?.control) return renderField({ name, value: rest.value || '', onChange: rest.onChange });

    return (
        <Controller
            name={name}
            control={context.control}
            rules={rules}
            render={({ field, fieldState: { error } }) => renderField(field, error)}
        />
    );
};
