import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import React from 'react';
import { useFormContext, Controller } from 'react-hook-form';

import type { TextFieldProps } from '@mui/material/TextField';
import type { RegisterOptions } from 'react-hook-form';


export interface AppSelectOption { label: string; value: string | number }

export type AppSelectProps = Omit<TextFieldProps, 'name'> & {
    name: string;
    options: AppSelectOption[];
    rules?: RegisterOptions;
};

export const AppSelect: React.FC<AppSelectProps> = ({ name, options, rules, helperText, ...rest }) => {
    const context = useFormContext();

    const renderField = (fieldProps: any, error?: any) => (
        <TextField
            {...fieldProps}
            {...rest}
            select
            error={!!error}
            helperText={error?.message || helperText}
        >
            {options.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                </MenuItem>
            ))}
        </TextField>
    );

    if (!context?.control) {
        return renderField({ name, value: rest.value || '', onChange: rest.onChange });
    }

    return (
        <Controller
            name={name}
            control={context.control}
            rules={rules}
            render={({ field, fieldState: { error } }) => renderField(field, error)}
        />
    );
};
